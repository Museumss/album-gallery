/* ============================================================
 * 数据层：相册读写（浏览器本地存储 + 种子数据兜底）
 * ============================================================ */
const Store = (() => {
  const KEY = window.GALLERY_CONFIG.storageKey;

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('读取本地相册失败，使用示例数据', e);
    }
    return JSON.parse(JSON.stringify(window.SEED_ALBUMS));
  }

  function write(albums) {
    localStorage.setItem(KEY, JSON.stringify(albums));
  }

  function getAll() {
    const list = read();
    return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  function getById(id) {
    return read().find((a) => a.id === id) || null;
  }

  function makeId() {
    return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function save(album) {
    const list = read();
    if (!album.id) album.id = makeId();
    const idx = list.findIndex((a) => a.id === album.id);
    if (idx >= 0) list[idx] = album;
    else list.push(album);
    write(list);
    return album;
  }

  function remove(id) {
    write(read().filter((a) => a.id !== id));
  }

  function replaceAll(albums) {
    write(albums);
  }

  /* 按名称 / 描述模糊搜索 */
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

  return { getAll, getById, save, remove, replaceAll, search, coverOf, makeId };
})();
