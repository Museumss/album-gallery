/* ============================================================
 * 图片处理管线（浏览器端）
 * ------------------------------------------------------------
 * 本地上传：等比缩放 → 可选水印 → 导出 WebP，降低体积；
 * 处理完成后可上传到 Cloudflare R2（Pages Functions 接口），
 * 也可直接使用返回的本地临时对象 URL。
 * ============================================================ */
const ImageKit = (() => {

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve({ img, url, revoke: true }); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  function loadDataUrl(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawLogo(ctx, logo, w, h, position, fontSize) {
    const targetH = Math.round(fontSize * 2);
    const ratio = logo.naturalWidth / logo.naturalHeight || 1;
    const logoW = Math.round(targetH * ratio);
    const margin = targetH;
    let x, y;
    if (position === 'center') { x = (w - logoW) / 2; y = (h - targetH) / 2; }
    else if (position === 'bottom-center') { x = (w - logoW) / 2; y = h - margin - targetH; }
    else { x = w - margin - logoW; y = h - margin - targetH; }
    ctx.drawImage(logo, x, y, logoW, targetH);
  }

  function drawWatermark(ctx, w, h, wm, logo) {
    if (!wm || !wm.enabled) return;
    ctx.save();
    ctx.globalAlpha = wm.opacity ?? 0.55;
    ctx.fillStyle = wm.color || '#ffffff';

    const fontSize = wm.fontSize || 24;
    ctx.font = `${fontSize}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;

    if (logo) {
      drawLogo(ctx, logo, w, h, wm.position, fontSize);
      ctx.restore();
      return;
    }

    const drawText = (x, y, align) => {
      ctx.textAlign = align || 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(wm.text || '', x, y);
    };

    const margin = Math.round(fontSize * 0.9);

    if (wm.position === 'tiled') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stepX = Math.max(220, w / 3);
      const stepY = Math.max(140, h / 3);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 12);
      for (let x = -w; x < w; x += stepX) {
        for (let y = -h; y < h; y += stepY) {
          ctx.fillText(wm.text || '', x, y);
        }
      }
    } else if (wm.position === 'center') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(wm.text || '', w / 2, h / 2);
    } else if (wm.position === 'bottom-center') {
      drawText(w / 2, h - margin, 'center');
    } else {
      drawText(w - margin, h - margin, 'right');
    }
    ctx.restore();
  }

  /**
   * 处理本地图片文件：缩放 + 水印 + WebP 导出
   * @param {File} file 原始图片
   * @param {object} settings 站点配置（maxWidth / webpQuality / watermark）
   * @returns {Promise<{blob, objectUrl, width, height, size, originalSize, savedRatio}>}
   */
  async function processFile(file, settings) {
    const { img, url, revoke } = await loadImageFromFile(file);
    try {
      const maxWidth = Number(settings.maxWidth) || 1600;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxWidth) {
        h = Math.round(h * (maxWidth / w));
        w = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      const wm = settings.watermark || {};
      const logo = wm.enabled && wm.logoDataUrl ? await loadDataUrl(wm.logoDataUrl) : null;
      drawWatermark(ctx, w, h, wm, logo);

      const quality = Number(settings.webpQuality) || 0.8;
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality)
      );
      if (!blob) throw new Error('WebP 导出失败，浏览器可能不支持');

      const objectUrl = URL.createObjectURL(blob);
      return {
        blob,
        objectUrl,
        width: w,
        height: h,
        size: blob.size,
        originalSize: file.size,
        savedRatio: file.size > 0 ? Math.max(0, 1 - blob.size / file.size) : 0,
        mimeType: 'image/webp'
      };
    } finally {
      if (revoke) URL.revokeObjectURL(url);
    }
  }

  /**
   * 上传处理后的图片到 R2（通过 Pages Functions /api/upload）
   * @returns {Promise<{url, key, size}>}
   */
  async function uploadToR2(blob, filename) {
    const form = new FormData();
    form.append('file', blob, filename || `photo-${Date.now()}.webp`);
    const res = await fetch(`${window.GALLERY_CONFIG.apiBase}/upload`, {
      method: 'POST',
      body: form
    });
    if (!res.ok) throw new Error('上传失败：' + res.status);
    return res.json();
  }

  /** 删除 R2 上的对象（按 key） */
  async function deleteFromR2(key) {
    const res = await fetch(`${window.GALLERY_CONFIG.apiBase}/upload?key=${encodeURIComponent(key)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('删除失败：' + res.status);
    return res.json();
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('读取文件失败'));
      reader.readAsDataURL(file);
    });
  }

  return { processFile, uploadToR2, deleteFromR2, fileToDataUrl, formatBytes };
})();
