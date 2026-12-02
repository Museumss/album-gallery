# 相册集展示站点

相册集展示站：网格陈列多个相册，点击进入浏览全部照片，支持按名称 / 描述搜索；桌面与移动端自适应，带加载动画。内置后台管理相册、图片库与站点配置；图片支持三方链接与本地上传，本地自动压缩为 WebP、可叠加水印，持久化存储到 Cloudflare R2 桶。通过 GitHub 仓库连接 Cloudflare Pages 一键部署。

## 功能

### 前台
- **网格相册墙**：封面、名称、日期、描述、照片数量、阅读量卡片式陈列，悬停浮起 + 封面放大
- **置顶相册**：后台可将相册置顶，固定展示在列表最前，带「置顶」徽标
- **相册详情**：网格展示全部照片，灯箱预览（上一张 / 下一张 / 方向键 / ESC 关闭），进入相册自动累计阅读量
- **搜索**：顶部搜索框实时按名称、描述、日期过滤
- **导航与页脚**：顶部「主页 / 关于」，底部版权信息（均可在后台配置）
- **响应式**：桌面多列 → 平板 → 手机自适应；启动转场、骨架屏、卡片渐入等加载动画

### 后台（`admin.html`）
- **相册管理**：新建 / 编辑 / 删除相册；维护封面、描述、日期、置顶；照片支持**三方链接**与**本地上传**两种方式
- **图片库**：集中查看已上传图片（尺寸、体积、上传时间），可删除；删除时同步清理 R2 对象
- **站点设置**：站点标题、关于页内容、页脚版权；WebP 质量与最大宽度；水印（文字 / Logo / 位置 / 不透明度 / 颜色）；R2 公共域名
- **导入 / 导出**：一键导出全量 JSON，可备份或替换种子数据

### 图片处理
- 本地上传：浏览器端等比缩放 → 可选水印 → 导出 **WebP**，实时显示压缩前后体积对比
- 上传到 **Cloudflare R2** 桶，通过公共域名访问，减轻本站流量压力
- 三方图片链接可直接粘贴使用，无需处理

## 目录结构

```
album-gallery/
├── index.html              # 前台（主页 / 详情 / 关于，hash 路由）
├── admin.html              # 后台（相册 / 图片库 / 站点设置）
├── css/
│   └── style.css
├── js/
│   ├── config.js           # 默认配置、后台密码
│   ├── data.js             # 示例相册种子数据
│   ├── store.js            # 数据层（R2 接口同步 + localStorage 兜底）
│   ├── imagekit.js         # 缩放 / 水印 / WebP 导出 / R2 上传删除
│   ├── app.js              # 前台逻辑
│   └── admin.js            # 后台逻辑
└── functions/               # Cloudflare Pages Functions（服务端接口）
    ├── _lib/r2.js          # R2 读写公共方法
    ├── api/data.js         # GET/PUT 相册、配置、媒体库
    ├── api/health.js       # GET 接口与 R2 绑定探测
    ├── api/upload.js       # POST 上传 / DELETE 删除图片
    └── api/views/[id].js    # POST 阅读量 +1
```

## 本地预览

```bash
cd album-gallery
python3 -m http.server 8080
# 前台 http://localhost:8080  后台 http://localhost:8080/admin.html
```

本地未绑定 R2 时：数据写入浏览器 localStorage，上传图片为临时对象 URL（刷新后失效）；接入线上 R2 后才会持久化。

## 部署到 GitHub

1. 在 GitHub 新建仓库（例如 `album-gallery`），不要自动生成 README。
2. 推送代码：

```bash
cd album-gallery
git init
git add .
git commit -m "相册集展示站点"
git branch -M main
git remote add origin https://github.com/<你的用户名>/album-gallery.git
git push -u origin main
```

## 创建 R2 存储桶

1. Cloudflare Dashboard → **R2** → **Create bucket**，命名（如 `album-gallery`）。
2. 进入桶 → **Settings** → **Public access**，开启 **r2.dev 公共访问**（或绑定自定义域名），复制公共域名，例如 `https://pub-xxxx.r2.dev`。

## 部署到 Cloudflare Pages 并绑定 R2

1. **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，选择仓库。
2. 构建配置（纯静态 + Functions，无需构建命令）：
   - **Production branch**：`main`
   - **Build command**：留空
   - **Build output directory**：`/`
3. 部署完成后，进入项目 → **Settings** → **Functions**：
   - **R2 bucket binding**：变量名 `BUCKET`，绑定上一步创建的桶
   - （可选）**Environment variable**：`R2_PUBLIC_URL` = 桶公共域名（不带结尾斜杠）
4. 重新部署一次使绑定生效。后续每次 `git push` 到 `main` 自动发布。

## 后台使用

- 入口：前台右上角「后台管理」，或直接访问 `admin.html`。
- 默认密码：`admin123`，**部署前修改** `js/config.js` 中的 `adminPassword`。
- 相册表单：粘贴三方链接，或点「上传」选择本地图片；图片自动压缩 WebP 并（已接入 R2 时）存入桶。
- 站点设置：保存后前台标题、关于、版权、水印与压缩参数即时生效。

## 数据存储说明

- 接入 R2 后：相册、配置、媒体库、阅读量保存在桶内 `data.json`，上传图片存于 `images/` 目录，多端共享。
- 未接入 R2：数据仅存当前浏览器 localStorage；可在后台「导出 JSON」备份，或用导出内容替换 `js/data.js` 种子数据后提交发布。
- 后台相册列表左上角有服务端状态徽章：
  - **服务端已连接 · R2 已绑定**：数据会持久化到桶，刷新 / 换设备不丢失。
  - **服务端已连接 · 未绑定 R2**：接口可用但桶未绑定，需在 Pages 设置里绑定 `BUCKET`。
  - **本地模式**：`/api` 接口不可达，数据只存当前浏览器，刷新换设备会丢失——按下方排查。

## 常见问题排查

### 保存后刷新，相册 / 图片又消失

1. **确认 Functions 被识别**：仓库根目录必须同时存在 `index.html` 和 `functions/` 文件夹（二者同级）。如果代码放在 `album-gallery/` 子目录里，Pages 不会加载 `functions/`，接口会 404。
2. 看后台状态徽章：显示「本地模式」说明接口没通。检查 Pages 项目是否重新部署过（绑定 R2 / 改完目录后需一次重新部署才生效）。
3. 确认 R2 绑定：项目 → Settings → Functions → 绑定里有 `BUCKET` → 你的桶。
4. 浏览器强制刷新（Ctrl/Cmd + Shift + R），排除旧静态资源缓存。
5. 接口正常但桶内 `data.json` 还是空时，新版程序会自动把本地已有数据回写一份到桶，不会再被空数据覆盖。

### 上传的图片前台打不开（404）

1. 桶的公共访问已开启：r2.dev 或自定义域名状态为「活动 / 已启用」。
2. 后台「站点设置 → R2 公共访问域名」填写的是桶根域名（不带结尾斜杠、不带 `images/` 路径），例如 `https://tu.376541.xyz`。
3. 自定义域名需在 Cloudflare DNS 里保持解析正常。

### 顶部导航左右顺序不对

标题应在左、「主页 / 关于」在右；若顺序错乱，多为旧 CSS 缓存，强制刷新即可。

## 自定义

- 主题色 / 间距 / 圆角：修改 `css/style.css` 顶部 CSS 变量。
- 示例图：`js/data.js` 使用 picsum 占位图，上线前替换为自己的图片。
- 图片处理参数：默认 WebP 质量 0.8、最大宽度 1600px，可在后台「站点设置」调整。
