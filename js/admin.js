/* ============================================================
 * 后台管理：登录 / 相册 / 图片库 / 站点设置 / 导入导出
 * ============================================================ */
(function () {
  const { adminPassword, sessionKey } = window.GALLERY_CONFIG;

  const loginView = document.getElementById('loginView');
  const adminView = document.getElementById('adminView');
  const passwordInput = document.getElementById('passwordInput');
  const loginBtn = document.getElementById('loginBtn');
  const tbody = document.getElementById('adminTbody');

  const modalMask = document.getElementById('modalMask');
  const modalTitle = document.getElementById('modalTitle');
  const form = document.getElementById('albumForm');
  const fTitle = document.getElementById('fTitle');
  const fDate = document.getElementById('fDate');
  const fDesc = document.getElementById('fDesc');
  const fCover = document.getElementById('fCover');
  const fPinned = document.getElementById('fPinned');
  const imageList = document.getElementById('imageList');
  const addImageBtn = document.getElementById('addImageBtn');
  const cancelBtn = document.getElementById('cancelBtn');

  const toastEl = document.getElementById('toast');
  let editingId = null;
  let logoDataUrl = '';

  /* ---------- 工具 ---------- */
  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot', "'": '&#39;'
    }[c]));
  }

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ---------- 登录 ---------- */
  function isAuthed() {
    return sessionStorage.getItem(sessionKey) === '1';
  }

  async function refreshStatus() {
    const el = document.getElementById('apiStatus');
    if (!el) return;
    try {
      const res = await fetch(`${window.GALLERY_CONFIG.apiBase}/health`);
      const h = await res.json();
      if (h.ok) {
        el.className = 'status-badge ok';
        el.textContent = h.bucket ? '服务端已连接 · R2 已绑定' : '服务端已连接 · 未绑定 R2';
      } else {
        throw new Error('bad health');
      }
    } catch (e) {
      el.className = 'status-badge warn';
      el.textContent = '本地模式：接口不可用，数据仅存当前浏览器';
    }
  }

  function showAdmin() {
    loginView.hidden = true;
    adminView.hidden = false;
    renderTable();
    renderMedia();
    fillSettings();
    refreshStatus();
  }

  loginBtn.addEventListener('click', () => {
    if (passwordInput.value === adminPassword) {
      sessionStorage.setItem(sessionKey, '1');
      showAdmin();
    } else {
      toast('密码错误');
      passwordInput.select();
    }
  });

  passwordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loginBtn.click();
  });

  /* ---------- 标签页 ---------- */
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });

  /* ---------- 相册列表 ---------- */
  function renderTable() {
    const albums = Store.getAll();
    if (!albums.length) {
      tbody.innerHTML = `
        <tr><td colspan="6" style="text-align:center;color:var(--text-sub);padding:32px">
          还没有相册，点击右上角「新建相册」开始创建</td></tr>`;
      return;
    }

    tbody.innerHTML = albums.map((a) => {
      const cover = Store.resolveUrl(Store.coverOf(a));
      const thumb = cover
        ? `<img class="admin-thumb" src="${escapeHTML(cover)}" alt="" onerror="this.style.visibility='hidden'" />`
        : '<div class="admin-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--text-faint)">🖼️</div>';
      const pin = a.pinned ? '<span class="pin-badge" style="position:static;display:inline-block;margin-left:6px">置顶</span>' : '';
      return `
        <tr>
          <td>${thumb}</td>
          <td>
            <div style="font-weight:600">${escapeHTML(a.title)}${pin}</div>
            <div style="color:var(--text-sub);font-size:13px;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              ${escapeHTML(a.description || '')}
            </div>
          </td>
          <td>${escapeHTML(a.date || '—')}</td>
          <td>${(a.images || []).length} 张</td>
          <td>👁 ${Number(a.views) || 0}</td>
          <td>
            <div class="row-actions">
              <button class="btn" data-action="edit" data-id="${escapeHTML(a.id)}">编辑</button>
              <button class="btn btn-danger" data-action="delete" data-id="${escapeHTML(a.id)}">删除</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'edit') openModal(Store.getById(id));
    if (btn.dataset.action === 'delete') {
      const album = Store.getById(id);
      if (album && confirm(`确定删除相册「${album.title}」吗？此操作不可恢复。`)) {
        Store.remove(id);
        toast('相册已删除');
        renderTable();
      }
    }
  });

  /* ---------- 图片行（链接 / 本地上传） ---------- */
  function addImageRow(url = '') {
    const row = document.createElement('div');
    row.className = 'image-row';
    row.innerHTML = `
      <img class="row-thumb" hidden alt="" />
      <input type="text" placeholder="照片 URL，或点击右侧按钮上传本地图片" value="${escapeHTML(url)}" />
      <input type="file" accept="image/*" hidden />
      <button type="button" class="btn upload-btn">上传</button>
      <button type="button" class="btn btn-danger remove-btn" title="移除">✕</button>
      <div class="upload-result" hidden></div>`;

    const input = row.querySelector('input[type="text"]');
    const fileInput = row.querySelector('input[type="file"]');
    const thumb = row.querySelector('.row-thumb');
    const result = row.querySelector('.upload-result');

    row.querySelector('.remove-btn').addEventListener('click', () => row.remove());
    row.querySelector('.upload-btn').addEventListener('click', () => fileInput.click());

    input.addEventListener('input', () => {
      if (input.value) { thumb.src = input.value; thumb.hidden = false; }
      else { thumb.hidden = true; }
    });

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      await handleUpload(row, file, input, thumb, result);
      fileInput.value = '';
    });

    if (url) { thumb.src = url; thumb.hidden = false; }
    imageList.appendChild(row);
  }

  async function handleUpload(row, file, input, thumb, result) {
    const settings = Store.getSettings();
    try {
      result.hidden = false;
      result.innerHTML = '⏳ 正在压缩为 WebP…';
      const processed = await ImageKit.processFile(file, settings);

      let url = processed.objectUrl;
      let key = null;
      let temp = true;

      if (Store.isApiReady()) {
        try {
          const res = await ImageKit.uploadToR2(
            processed.blob,
            file.name.replace(/\.\w+$/, '') + '-' + Date.now() + '.webp'
          );
          url = res.url;
          key = res.key;
          temp = false;
        } catch (e) {
          toast('R2 上传失败，已用本地临时链接');
        }
      } else {
        toast('未接入服务端，图片仅本地临时保留');
      }

      Store.addMedia({
        url, key,
        size: processed.size,
        width: processed.width,
        height: processed.height,
        name: file.name,
        addedAt: Date.now(),
        temp
      });

      input.value = url;
      thumb.src = url;
      thumb.hidden = false;
      result.innerHTML = `
        <span class="size-badge">WebP ${ImageKit.formatBytes(processed.size)}</span>
        <span>原图 ${ImageKit.formatBytes(file.size)}，压缩 ${Math.round(processed.savedRatio * 100)}%</span>
        ${temp ? '<span style="color:#dc2626">未持久化</span>' : ''}`;
    } catch (err) {
      result.hidden = true;
      toast(err.message || '图片处理失败');
    }
  }

  function collectImages() {
    return [...imageList.querySelectorAll('input[type="text"]')]
      .map((i) => i.value.trim())
      .filter(Boolean);
  }

  /* ---------- 相册弹窗 ---------- */
  function openModal(album) {
    editingId = album ? album.id : null;
    modalTitle.textContent = album ? '编辑相册' : '新建相册';
    fTitle.value = album ? album.title : '';
    fDate.value = album ? (album.date || '') : new Date().toISOString().slice(0, 10);
    fDesc.value = album ? (album.description || '') : '';
    fCover.value = album ? (album.cover || '') : '';
    fPinned.checked = album ? !!album.pinned : false;
    imageList.innerHTML = '';
    (album && album.images ? album.images : []).forEach((u) => addImageRow(u));
    if (!imageList.children.length) addImageRow();
    modalMask.classList.add('open');
  }

  function closeModal() {
    modalMask.classList.remove('open');
    form.reset();
  }

  document.getElementById('newBtn').addEventListener('click', () => openModal(null));
  cancelBtn.addEventListener('click', closeModal);
  addImageBtn.addEventListener('click', () => addImageRow());

  modalMask.addEventListener('click', (e) => {
    if (e.target === modalMask) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const images = collectImages();
    const existing = editingId ? Store.getById(editingId) : null;
    const album = {
      id: editingId || undefined,
      title: fTitle.value.trim(),
      date: fDate.value,
      description: fDesc.value.trim(),
      cover: fCover.value.trim(),
      images,
      pinned: fPinned.checked,
      views: existing ? existing.views : 0
    };
    if (!album.title) { toast('请填写相册名称'); return; }
    Store.save(album);
    toast(editingId ? '相册已更新' : '相册已创建');
    closeModal();
    renderTable();
  });

  /* ---------- 图片库 ---------- */
  function renderMedia() {
    const media = Store.getMedia();
    const grid = document.getElementById('mediaGrid');
    const summary = document.getElementById('mediaSummary');

    if (!media.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="icon">🖼️</div>
          <div>还没有已上传的图片，可在「相册管理」中上传本地图片</div>
        </div>`;
      summary.textContent = '';
      return;
    }

    const total = media.reduce((sum, m) => sum + (Number(m.size) || 0), 0);
    summary.textContent = `共 ${media.length} 张 · ${ImageKit.formatBytes(total)}`;

    grid.innerHTML = media.map((m, i) => `
      <div class="media-card">
        <div class="media-thumb">
          <img src="${escapeHTML(Store.resolveUrl(m.url))}" alt="" loading="lazy" onerror="this.parentElement.textContent='🖼️'" />
        </div>
        <div class="media-meta">
          <div class="media-name">${escapeHTML(m.name || '未命名')}</div>
          <div>${ImageKit.formatBytes(m.size)}${m.width ? ` · ${m.width}×${m.height}` : ''}</div>
          <div>${m.addedAt ? new Date(m.addedAt).toLocaleDateString() : ''}</div>
        </div>
        <div class="media-actions">
          <button class="btn btn-danger" data-url="${escapeHTML(m.url)}" data-key="${escapeHTML(m.key || '')}">删除</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('mediaGrid').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-url]');
    if (!btn) return;
    if (!confirm('确定删除这张图片吗？若已被相册引用，请先在相册中移除。')) return;
    try {
      if (btn.dataset.key && Store.isApiReady()) {
        await ImageKit.deleteFromR2(btn.dataset.key);
      }
      Store.removeMedia(btn.dataset.url);
      toast('图片已删除');
      renderMedia();
      renderTable();
    } catch (err) {
      toast(err.message || '删除失败');
    }
  });

  /* ---------- 站点设置 ---------- */
  function fillSettings() {
    const s = Store.getSettings();
    document.getElementById('sSiteTitle').value = s.siteTitle || '';
    document.getElementById('sCopyright').value = s.copyright || '';
    document.getElementById('sAbout').value = s.aboutText || '';
    document.getElementById('sQuality').value = s.webpQuality;
    document.getElementById('sMaxWidth').value = s.maxWidth;
    document.getElementById('sR2Url').value = s.r2PublicUrl || '';

    document.getElementById('sWmEnabled').checked = !!s.watermark.enabled;
    document.getElementById('sWmText').value = s.watermark.text || '';
    document.getElementById('sWmPosition').value = s.watermark.position || 'bottom-right';
    document.getElementById('sWmOpacity').value = s.watermark.opacity;
    document.getElementById('sWmColor').value = s.watermark.color || '#ffffff';
    logoDataUrl = s.watermark.logoDataUrl || '';
    renderLogoPreview();
  }

  function renderLogoPreview() {
    const box = document.getElementById('logoPreview');
    box.innerHTML = logoDataUrl
      ? `<img src="${logoDataUrl}" alt="水印 Logo" style="height:48px;border-radius:8px" />`
      : '';
  }

  document.getElementById('sWmLogo').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      logoDataUrl = await ImageKit.fileToDataUrl(file);
      renderLogoPreview();
      toast('Logo 已载入，保存设置后生效');
    } catch (err) {
      toast(err.message || 'Logo 读取失败');
    }
  });

  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    Store.saveSettings({
      siteTitle: document.getElementById('sSiteTitle').value.trim(),
      copyright: document.getElementById('sCopyright').value.trim(),
      aboutText: document.getElementById('sAbout').value,
      webpQuality: Number(document.getElementById('sQuality').value) || 0.8,
      maxWidth: Number(document.getElementById('sMaxWidth').value) || 1600,
      r2PublicUrl: document.getElementById('sR2Url').value.trim().replace(/\/$/, ''),
      watermark: {
        enabled: document.getElementById('sWmEnabled').checked,
        text: document.getElementById('sWmText').value.trim(),
        position: document.getElementById('sWmPosition').value,
        opacity: Number(document.getElementById('sWmOpacity').value) || 0.55,
        color: document.getElementById('sWmColor').value,
        fontSize: 24,
        logoDataUrl
      }
    });
    toast('站点设置已保存');
  });

  /* ---------- 导入 / 导出 ---------- */
  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([Store.exportDB()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gallery-data.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('已导出 gallery-data.json');
  });

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());

  importFile.addEventListener('change', () => {
    const file = importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Store.importDB(reader.result);
        toast('导入成功');
        renderTable();
        renderMedia();
        fillSettings();
      } catch (err) {
        toast('导入失败：' + err.message);
      }
      importFile.value = '';
    };
    reader.readAsText(file);
  });

  /* ---------- 启动 ---------- */
  window.addEventListener('DOMContentLoaded', async () => {
    await Store.init();
    if (isAuthed()) showAdmin();
  });
})();
