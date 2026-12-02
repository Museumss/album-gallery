/* ============================================================
 * 前台展示：路由 / 搜索 / 网格 / 详情 / 灯箱 / 关于 / 配置
 * ============================================================ */
(function () {
  const homeView = document.getElementById('homeView');
  const detailView = document.getElementById('detailView');
  const aboutView = document.getElementById('aboutView');
  const albumGrid = document.getElementById('albumGrid');
  const photoGrid = document.getElementById('photoGrid');
  const searchInput = document.getElementById('searchInput');
  const resultMeta = document.getElementById('resultMeta');

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCounter = document.getElementById('lbCounter');

  let lightboxImages = [];
  let lightboxIndex = 0;

  /* ---------- 工具 ---------- */
  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot', "'": '&#39;'
    }[c]));
  }

  function coverHTML(album) {
    const cover = Store.resolveUrl(Store.coverOf(album));
    if (!cover) return '<div class="cover-fallback">🖼️</div>';
    return `<img src="${escapeHTML(cover)}" alt="${escapeHTML(album.title)}封面"
      loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
      <div class="cover-fallback" style="display:none">🖼️</div>`;
  }

  /* ---------- 站点配置应用 ---------- */
  function applySettings() {
    const s = Store.getSettings();
    document.title = s.siteTitle || '相册集展示';
    document.getElementById('brandTitle').textContent = s.siteTitle || '相册集展示';
    document.getElementById('footerCopyright').textContent = s.copyright || '';

    const about = document.getElementById('aboutContent');
    about.innerHTML = (s.aboutText || '')
      .split('\n').filter((p) => p.trim())
      .map((p) => `<p>${escapeHTML(p)}</p>`).join('');
  }

  /* ---------- 首页渲染 ---------- */
  function renderHome() {
    const keyword = searchInput.value;
    const albums = Store.search(keyword);

    detailView.hidden = true;
    aboutView.hidden = true;
    homeView.hidden = false;
    setActiveNav('home');

    resultMeta.textContent = keyword
      ? `找到 ${albums.length} 个与“${keyword}”相关的相册`
      : `共 ${albums.length} 个相册`;

    if (!albums.length) {
      albumGrid.innerHTML = `
        <div class="empty-state">
          <div class="icon">🔍</div>
          <div>没有找到匹配的相册，换个关键词试试</div>
        </div>`;
      return;
    }

    albumGrid.innerHTML = albums.map((a, i) => `
      <div class="album-card" style="animation-delay:${Math.min(i * 60, 480)}ms"
        data-id="${escapeHTML(a.id)}" role="button" tabindex="0"
        aria-label="查看相册 ${escapeHTML(a.title)}">
        <div class="album-cover skeleton">
          ${coverHTML(a)}
          ${a.pinned ? '<span class="pin-badge">置顶</span>' : ''}
          <span class="album-count">${(a.images || []).length} 张</span>
        </div>
        <div class="album-info">
          <div class="album-title">${escapeHTML(a.title)}</div>
          <div class="album-date">
            ${escapeHTML(a.date || '—')}
            <span class="views">👁 ${Number(a.views) || 0} 次阅读</span>
          </div>
          <div class="album-desc">${escapeHTML(a.description || '')}</div>
        </div>
      </div>
    `).join('');

    albumGrid.querySelectorAll('.album-cover img').forEach((img) => {
      const done = () => img.parentElement.classList.remove('skeleton');
      img.complete ? done() : img.addEventListener('load', done);
      img.addEventListener('error', done);
    });
  }

  /* ---------- 详情渲染 ---------- */
  async function renderDetail(id) {
    const album = Store.getById(id);
    homeView.hidden = true;
    aboutView.hidden = true;
    detailView.hidden = false;
    setActiveNav('');

    if (!album) {
      document.querySelector('#detailHead').innerHTML =
        '<div class="empty-state"><div class="icon">📭</div><div>相册不存在或已被删除</div></div>';
      photoGrid.innerHTML = '';
      return;
    }

    const views = await Store.bumpViews(id);

    document.getElementById('detailTitle').textContent = album.title;
    document.getElementById('detailMeta').textContent =
      `${album.date || '—'} · ${(album.images || []).length} 张照片 · 👁 ${views} 次阅读`;
    document.getElementById('detailDesc').textContent = album.description || '';

    const images = album.images || [];
    if (!images.length) {
      photoGrid.innerHTML = `
        <div class="empty-state">
          <div class="icon">🗂️</div>
          <div>这个相册还没有照片，可在后台添加</div>
        </div>`;
      return;
    }

    photoGrid.innerHTML = images.map((url, i) => `
      <div class="photo-item skeleton" style="animation-delay:${Math.min(i * 50, 400)}ms"
        data-index="${i}" role="button" tabindex="0" aria-label="预览第 ${i + 1} 张">
        <img src="${escapeHTML(Store.resolveUrl(url))}" alt="${escapeHTML(album.title)} 第 ${i + 1} 张"
          loading="lazy" onerror="this.parentElement.style.background='#f3f4f6'" />
      </div>
    `).join('');

    photoGrid.querySelectorAll('.photo-item img').forEach((img) => {
      const done = () => img.parentElement.classList.remove('skeleton');
      img.complete ? done() : img.addEventListener('load', done);
      img.addEventListener('error', done);
    });

    lightboxImages = images;
  }

  /* ---------- 关于页 ---------- */
  function renderAbout() {
    homeView.hidden = true;
    detailView.hidden = true;
    aboutView.hidden = false;
    setActiveNav('about');
  }

  function setActiveNav(route) {
    document.querySelectorAll('#topnav a[data-route]').forEach((a) => {
      a.classList.toggle('active', a.dataset.route === route);
    });
  }

  /* ---------- 灯箱 ---------- */
  function openLightbox(index) {
    if (!lightboxImages.length) return;
    lightboxIndex = index;
    updateLightbox();
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function updateLightbox() {
    const total = lightboxImages.length;
    lbImg.src = Store.resolveUrl(lightboxImages[lightboxIndex]);
    lbCounter.textContent = `${lightboxIndex + 1} / ${total}`;
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    lightboxIndex = (lightboxIndex + delta + lightboxImages.length) % lightboxImages.length;
    updateLightbox();
  }

  /* ---------- 路由 ---------- */
  function route() {
    const hash = location.hash || '#/';
    const match = hash.match(/^#\/album\/([^/]+)/);
    if (match) renderDetail(decodeURIComponent(match[1]));
    else if (hash === '#/about') renderAbout();
    else renderHome();
    window.scrollTo({ top: 0 });
  }

  /* ---------- 事件绑定 ---------- */
  searchInput.addEventListener('input', () => {
    if (!homeView.hidden) renderHome();
  });

  albumGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.album-card');
    if (card) location.hash = `#/album/${card.dataset.id}`;
  });

  albumGrid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const card = e.target.closest('.album-card');
    if (card) location.hash = `#/album/${card.dataset.id}`;
  });

  photoGrid.addEventListener('click', (e) => {
    const item = e.target.closest('.photo-item');
    if (item) openLightbox(Number(item.dataset.index));
  });

  document.getElementById('lbClose').addEventListener('click', closeLightbox);
  document.getElementById('lbPrev').addEventListener('click', () => stepLightbox(-1));
  document.getElementById('lbNext').addEventListener('click', () => stepLightbox(1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  });

  window.addEventListener('hashchange', route);

  /* ---------- 启动 ---------- */
  window.addEventListener('DOMContentLoaded', async () => {
    await Store.init();
    applySettings();
    route();
    setTimeout(() => document.getElementById('splash').classList.add('hide'), 420);
  });
})();
