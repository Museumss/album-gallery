/* ============================================================
 * 站点配置（默认值）
 * ------------------------------------------------------------
 * adminPassword    后台登录密码（部署前务必修改）
 * storageKey       本地存储键名（API 不可用时的兜底存储）
 * apiBase          Pages Functions 接口前缀（数据 / 上传 / 阅读量）
 * defaultSettings  站点默认配置，后台「站点设置」可覆盖并持久化
 * ============================================================ */
window.GALLERY_CONFIG = {
  adminPassword: 'admin123',
  storageKey: 'album-gallery-db',
  sessionKey: 'album-gallery-admin',
  apiBase: '/api'
};

window.DEFAULT_SETTINGS = {
  siteTitle: '相册集展示',
  aboutText: '这里收录了旅途中的风景、星河与四季。\n每一个相册都是一段时光的纪念，欢迎慢慢浏览。',
  copyright: '© 2026 相册集展示. 保留所有权利',

  // 图片处理（WebP 压缩）
  webpQuality: 0.8,    // 0 - 1，越高越清晰、体积越大
  maxWidth: 1600,      // 导出图片最大宽度（px），等比缩放

  // 水印
  watermark: {
    enabled: false,
    text: '相册集展示',
    logoDataUrl: '',
    position: 'bottom-right', // bottom-right | bottom-center | center | tiled
    opacity: 0.55,
    color: '#ffffff',
    fontSize: 24
  },

  // R2 公共访问域名（绑定桶的 r2.dev 或自定义域名，不带结尾斜杠）
  r2PublicUrl: ''
};
