/* ============================================================
 * 示例相册数据（种子数据）
 * ------------------------------------------------------------
 * 首次打开时写入浏览器本地存储；后台可新增 / 编辑 / 删除，
 * 也可在后台「导出 JSON」后替换本文件，提交到 GitHub 实现
 * 多端共享。字段说明：
 *   id          唯一标识
 *   title       相册名称（可被搜索）
 *   date        创建日期 YYYY-MM-DD
 *   description 相册描述（可被搜索）
 *   cover       封面图 URL；留空则取 images 的第一张
 *   images      图片 URL 数组
 *   pinned      是否置顶（true 排在最前）
 *   views       阅读量
 * ============================================================ */
window.SEED_ALBUMS = [
  {
    id: 'galaxy',
    title: '星河灿烂',
    date: '2024-03-15',
    description: '星河灿烂，若出其里',
    cover: 'https://picsum.photos/seed/galaxy-cover/1200/800',
    images: [
      'https://picsum.photos/seed/galaxy-1/1200/800',
      'https://picsum.photos/seed/galaxy-2/1200/800',
      'https://picsum.photos/seed/galaxy-3/1200/800',
      'https://picsum.photos/seed/galaxy-4/1200/800',
      'https://picsum.photos/seed/galaxy-5/1200/800',
      'https://picsum.photos/seed/galaxy-6/1200/800'
    ],
    pinned: true,
    views: 128
  },
  {
    id: 'geeker',
    title: 'YGeeker',
    date: '2024-07-11',
    description: 'YGeeker图鉴',
    cover: 'https://picsum.photos/seed/ygeeker-cover/1200/800',
    images: [
      'https://picsum.photos/seed/ygeeker-1/1200/800',
      'https://picsum.photos/seed/ygeeker-2/1200/800',
      'https://picsum.photos/seed/ygeeker-3/1200/800',
      'https://picsum.photos/seed/ygeeker-4/1200/800'
    ],
    pinned: false,
    views: 64
  },
  {
    id: 'nature',
    title: '自然风光',
    date: '2024-03-15',
    description: '美丽的自然风光摄影集',
    cover: 'https://picsum.photos/seed/nature-cover/1200/800',
    images: [
      'https://picsum.photos/seed/nature-1/1200/800',
      'https://picsum.photos/seed/nature-2/1200/800',
      'https://picsum.photos/seed/nature-3/1200/800',
      'https://picsum.photos/seed/nature-4/1200/800'
    ],
    pinned: false,
    views: 92
  },
  {
    id: 'seasons',
    title: '四季',
    date: '2024-03-16',
    description: '山河四季',
    cover: 'https://picsum.photos/seed/seasons-cover/1200/800',
    images: [
      'https://picsum.photos/seed/seasons-spring/1200/800',
      'https://picsum.photos/seed/seasons-summer/1200/800',
      'https://picsum.photos/seed/seasons-autumn/1200/800',
      'https://picsum.photos/seed/seasons-winter/1200/800'
    ],
    pinned: false,
    views: 47
  },
  {
    id: 'color',
    title: '色彩几何',
    date: '2024-05-02',
    description: '缤纷色彩与几何构成的创意图集',
    cover: 'https://picsum.photos/seed/color-cover/1200/800',
    images: [
      'https://picsum.photos/seed/color-1/1200/800',
      'https://picsum.photos/seed/color-2/1200/800',
      'https://picsum.photos/seed/color-3/1200/800'
    ],
    pinned: false,
    views: 31
  }
];
