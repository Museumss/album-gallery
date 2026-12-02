/* ============================================================
 * 数据层：相册 / 站点配置 / 媒体库 / 阅读量
 * ------------------------------------------------------------
 * 优先与 Pages Functions（R2 存储）同步；接口不可用时回退到
 * 浏览器 localStorage 兜底。数据结构：
 *   { albums: [], settings: {}, media: [] }
 * ============================================================ */
const Store = (() => {
  const KEY = window.GALLERY_CONFIG.storageKey;
  const API = window.GALLERY_CONFIG.apiBase;

  let db = { albums: [], settings: mergedSettings({}), media: [] };
  let apiReady = false;

  function mergedSettings(saved) {
    const def = window.DEFAULT_SETTINGS;
    return {
      ...def,
      ...(saved || {}),
      watermark: { ...def.watermark, ...((saved || {}).watermark || {}) }
    };
  }

  /* ---------- 本地读写 ---------- */
  function readLocal() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          albums: Array.isArray(parsed.albums) ? parsed.albums : parsed,
          settings: mergedSettings(parsed.settings),
          media: Array.isArray(parsed.media) ? parsed.media : []
        };
      }
    } catch (e) {
      console.warn('读取本地数据失败，使用示例数据', e);
    }
    return {
      albums: JSON.parse(JSON.stringify(window.SEED_ALBUMS)),
      settings: mergedSettings({}),
      media: []
    };
  }

  function writeLocal() {
    localStorage.setItem(KEY, JSON.stringify(db));
  }

  /* ---------- API 同步（尽力而为，失败不影响本地使用） ---------- */
  async function apiGet() {
    const res = await fetch(`${API}/data`);
    if (!res.ok) throw new Error('data api ' + res.status);
    return res.json();
  }

  async function apiPut() {
    await fetch(`${API}/data`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db)
    });
  }

  async function persist() {
    writeLocal();
    if (!apiReady) return;
    try { await apiPut(); } catch (e) { console.warn('同步到服务端失败', e); }
  }

  /* 启动：先拉取 R2/接口数据，失败则用本地 / 种子数据 */
  async function init() {
    try {
      const remote = await apiGet();
      db = {
        albums: Array.isArray(remote.albums) ? remote.albums : [],
        settings: mergedSettings(remote.settings),
        media: Array.isArray(remote.media) ? remote.media : []
      };
      apiReady = true;
    } catch (e) {
      db = readLocal();
      apiReady = false;
    }
    writeLocal();
    return db;
  }

  /* ---------- 排序：置顶优先，其次日期倒序 ---------- */
  function sortList(list) {
    return [...list].sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return (b.date || '').localeCompare(a.date || '');
    });
  }

  /* ---------- 相册 ---------- */
  function getAll() { return sortList(db.albums); }

  function getById(id) {
    return db.albums.find((a) => a.id === id) || null;
  }

  function makeId() {
    return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function save(album) {
    if (!album.id) album.id = makeId();
    const idx = db.albums.findIndex((a) => a.id === album.id);
    if (idx >= 0) db.albums[idx] = album;
    else db.albums.push(album);
    persist();
    return album;
  }

  function remove(id) {
    db.albums = db.albums.filter((a) => a.id !== id);
    persist();
  }

  function replaceAll(albums) {
    db.albums = albums;
    persist();
  }

  function search(keyword) {
    const kw = (keyword || '').trim().toLowerCase();
    const list = getAll();
    if (!kw) return list;
    return list.filter((a) =>
      [a.title, a.description, a.date].join(' ').toLowerCase().includes(kw)
    );
  }

  function coverOf(album) {
    return album.cover || (album.images && album.images[0]) || '';
  }

  /* ---------- 阅读量 ---------- */
  async function bumpViews(id) {
    const album = getById(id);
    if (!album) return 0;
    album.views = (Number(album.views) || 0) + 1;
    persist();
    if (apiReady) {
      try {
        const res = await fetch(`${API}/views/${encodeURIComponent(id)}`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.views === 'number') {
            album.views = data.views;
            writeLocal();
          }
        }
      } catch (e) { /* 接口不可用时保留本地计数 */ }
    }
    return album.views;
  }

  /* ---------- 站点配置 ---------- */
  function getSettings() { return db.settings; }

  function saveSettings(partial) {
    db.settings = mergedSettings({ ...db.settings, ...partial });
    persist();
    return db.settings;
  }

  /* ---------- 媒体库 ---------- */
  function getMedia() { return [...db.media].reverse(); }

  function addMedia(entry) {
    db.media.push(entry);
    persist();
  }

  function removeMedia(url) {
    db.media = db.media.filter((m) => m.url !== url);
    persist();
  }

  /* ---------- 导入 / 导出 ---------- */
  function exportDB() {
    return JSON.stringify(db, null, 2);
  }

  function importDB(data) {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    db = {
      albums: Array.isArray(parsed.albums) ? parsed.albums : parsed,
      settings: mergedSettings(parsed.settings),
      media: Array.isArray(parsed.media) ? parsed.media : []
    };
    persist();
  }

  return {
    init, getAll, getById, save, remove, replaceAll, search, coverOf,
    bumpViews, getSettings, saveSettings, getMedia, addMedia, removeMedia,
    exportDB, importDB, makeId, isApiReady: () => apiReady
  };
})();
