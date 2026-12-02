/* ============================================================
 * 后台管理：登录 / 相册增删改查 / 导入导出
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
  const imageList = document.getElementById('imageList');
  const addImageBtn = document.getElementById('addImageBtn');
  const cancelBtn = document.getElementById('cancelBtn');

  const toastEl = document.getElementById('toast');

  let editingId = null;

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
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------- 登录 ---------- */
  function isAuthed() {
    return sessionStorage.getItem(sessionKey) === '1';
  }

  function showAdmin() {
    loginView.hidden = true;
    adminView.hidden = false;
    renderTable();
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

  /* ---------- 列表渲染 ---------- */
  function renderTable() {
    const albums = Store.getAll();
    if (!albums.length) {
      tbody.innerHTML = `
        <tr><td colspan="5" style="text-align:center;color:var(--text-sub);padding:32px">
          还没有相册，点击右上角「新建相册」开始创建</td></tr>`;
      return;
    }

    tbody.innerHTML = albums.map((a) => {
      const cover = Store.coverOf(a);
      const thumb = cover
        ? `<img class="admin-thumb" src="${escapeHTML(cover)}" alt="" onerror="this.style.visibility='hidden'" />`
        : '<div class="admin-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--text-faint)">🖼️</div>';
      return `
        <tr>
          <td>${thumb}</td>
          <td>
            <div style="font-weight:600">${escapeHTML(a.title)}</div>
            <div style="color:var(--text-sub);font-size:13px;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
              ${escapeHTML(a.description || '')}
            </div>
          </td>
          <td>${escapeHTML(a.date || '—')}</td>
          <td>${(a.images || []).length} 张</td>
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

  /* ---------- 弹窗表单 ---------- */
  function addImageRow(url = '') {
    const row = document.createElement('div');
    row.className = 'image-row';
    row.innerHTML = `
      <input type="text" placeholder="照片 URL，例如 https://…/photo.jpg" value="${escapeHTML(url)}" />
      <button type="button" class="btn btn-danger" title="移除">✕</button>`;
    row.querySelector('button').addEventListener('click', () => row.remove());
    imageList.appendChild(row);
  }

  function collectImages() {
    return [...imageList.querySelectorAll('input')]
      .map((i) => i.value.trim())
      .filter(Boolean);
  }

  function openModal(album) {
    editingId = album ? album.id : null;
    modalTitle.textContent = album ? '编辑相册' : '新建相册';
    fTitle.value = album ? album.title : '';
    fDate.value = album ? (album.date || '') : new Date().toISOString().slice(0, 10);
    fDesc.value = album ? (album.description || '') : '';
    fCover.value = album ? (album.cover || '') : '';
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
    const album = {
      id: editingId || undefined,
      title: fTitle.value.trim(),
      date: fDate.value,
      description: fDesc.value.trim(),
      cover: fCover.value.trim(),
      images
    };
    if (!album.title) { toast('请填写相册名称'); return; }
    Store.save(album);
    toast(editingId ? '相册已更新' : '相册已创建');
    closeModal();
    renderTable();
  });

  /* ---------- 导入 / 导出 ---------- */
  document.getElementById('exportBtn').addEventListener('click', () => {
    const data = JSON.stringify(Store.getAll(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'albums.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('已导出 albums.json');
  });

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());

  importFile.addEventListener('change', () => {
    const file = importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data)) throw new Error('格式应为相册数组');
        Store.replaceAll(data);
        toast('导入成功');
        renderTable();
      } catch (err) {
        toast('导入失败：' + err.message);
      }
      importFile.value = '';
    };
    reader.readAsText(file);
  });

  /* ---------- 启动 ---------- */
  if (isAuthed()) showAdmin();
})();
