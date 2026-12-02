# 相册集展示站点

一个纯静态的相册集展示站：网格陈列多个相册，点击进入相册浏览全部照片，支持按名称 / 描述搜索，桌面与移动端自适应，带优雅的加载动画；内置后台可新建、编辑、删除相册集。可通过 GitHub 仓库连接 Cloudflare Pages 一键部署。

## 功能

- **网格相册墙**：封面、名称、日期、描述、照片数量卡片式陈列，悬停浮起 + 封面放大
- **相册详情**：点击卡片进入相册，网格展示全部照片，点击弹出灯箱预览（上一张 / 下一张 / 键盘方向键 / ESC 关闭）
- **搜索**：顶部搜索框实时按相册名称、描述、日期过滤
- **响应式**：桌面 4 列 → 平板 2~3 列 → 手机 2 列 / 单列自适应
- **加载体验**：启动转场动画、图片骨架屏、卡片渐入上浮、灯箱淡入
- **后台管理**：`admin.html` 密码登录，支持新建 / 编辑 / 删除相册、维护封面与照片列表、JSON 导入导出

## 目录结构

```
album-gallery/
├── index.html        # 前台展示页（相册墙 + 详情 + 灯箱，hash 路由）
├── admin.html        # 后台管理页（登录 + 相册管理）
├── css/
│   └── style.css      # 全局样式 / 响应式 / 动画
└── js/
    ├── config.js     # 站点配置（后台密码、存储键名）
    ├── data.js       # 示例相册种子数据
    ├── store.js      # 数据读写层（本地存储 + 搜索 + CRUD）
    ├── app.js        # 前台逻辑
    └── admin.js      # 后台逻辑
```

## 本地预览

无需构建，任意静态服务器即可：

```bash
cd album-gallery
# 方式一：Python
python3 -m http.server 8080
# 方式二：Node
npx serve .
```

浏览器打开 `http://localhost:8080`，后台地址 `http://localhost:8080/admin.html`。

## 部署到 GitHub

1. 在 GitHub 新建仓库（例如 `album-gallery`），不要自动生成 README。
2. 在本目录初始化并推送：

```bash
cd album-gallery
git init
git add .
git commit -m "相册集展示站点"
git branch -M main
git remote add origin https://github.com/<你的用户名>/album-gallery.git
git push -u origin main
```

## 部署到 Cloudflare Pages

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)，进入 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择刚才的 GitHub 仓库，点击 **Begin setup**。
3. 构建配置（纯静态站点，无需构建命令）：
   - **Production branch**：`main`
   - **Build command**：留空
   - **Build output directory**：`/`（根目录）
4. 点击 **Save and Deploy**，等待部署完成后即可获得 `https://<项目名>.pages.dev` 域名。
5. 后续每次 `git push` 到 `main`，Cloudflare Pages 自动重新部署。

## 后台使用

- 入口：站点页脚导航的「后台管理」，或直接访问 `admin.html`。
- 默认密码：`admin123`。**部署前请修改** `js/config.js` 中的 `adminPassword`。
- 操作：
  - **新建相册**：填写名称、日期、描述、封面 URL，逐张添加照片 URL；封面留空时自动取第一张照片。
  - **编辑 / 删除**：列表每行对应操作；删除前有二次确认。
  - **导出 JSON**：把当前所有相册下载为 `albums.json`。
  - **导入 JSON**：从 JSON 文件恢复 / 批量替换相册数据。

## 数据持久化说明（重要）

站点为纯静态架构，相册数据默认保存在**当前浏览器的 localStorage** 中：后台修改只影响本机浏览器，换设备或清缓存后会回到 `js/data.js` 中的示例数据。若需要让所有访客看到同一套相册，二选一：

1. **随代码发布（推荐，简单）**：在后台点「导出 JSON」，用导出内容替换 `js/data.js` 中 `window.SEED_ALBUMS` 的数组，提交推送到 GitHub，Cloudflare Pages 自动发布。
2. **接入 Cloudflare KV（多端共享，可选）**：在 Cloudflare Pages 项目绑定一个 KV 命名空间，再为 `store.js` 增加 `/api/albums` 的读写接口（Pages Functions），把 `read/write` 改为调用接口即可；需要时可在此基础上扩展。

## 替换示例图片

- 在线图：在后台表单中直接填写图片 URL（建议图床或自己的对象存储）。
- 本地图：把图片放入项目目录（如 `images/`），表单中填写相对路径 `images/xxx.jpg` 后随仓库一起部署。
- 示例数据使用 `picsum.photos` 占位图，上线前请替换为自己的图片。

## 自定义

- 主题色、间距、圆角：修改 `css/style.css` 顶部的 CSS 变量（`--primary`、`--radius` 等）。
- 站点名称：修改 `index.html` / `admin.html` 顶部 `.brand` 文案。
- 示例相册：编辑 `js/data.js` 中的 `window.SEED_ALBUMS`。
