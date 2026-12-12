# Wang yingqi 宅男宝藏小屋

> 个人博客：记录编程学习、动漫讨论、照片和日常。用 Next.js 16 写成，内容是磁盘上的 Markdown，界面是毛玻璃 + 粒子特效，还有一艘能拖着转的点云战舰。

[在线访问](http://43.143.123.128/) · [GitHub](https://github.com/Yingqi0709) · [Gitee](https://gitee.com/Wang-yingqi0709)

![Next.js](https://img.shields.io/badge/Next.js-16.2-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-GPL--3.0-blue)

![首页（夜间模式）](docs/screenshots/home-dark.webp)

## 这个站点有什么

- **内容即文件**：文章、动漫讨论、说说都是 `posts/` `chatters/` `moments/` 里的 `.md`，改文件就是发内容，不依赖数据库。
- **两套皮肤**：日间樱花飘落、夜间萤火虫飞舞，草地随风摆动，切换时全站 1 秒渐变过渡。
- **能拖的交互**：手机上导航是一个可以拨动旋转的圆盘；桌宠「雷电将军」可以拖动、换姿势、收起；点击页面有水波纹。
- **点云战舰**：`/modeling` 把 57,682 个点用 WebGL 渲染成巡洋舰，带三艘僚机、尾焰和两块仪表屏，拖动可 360° 观察。
- **在线音乐**：接网易云歌单，解析 LRC 歌词，首页/文章侧栏/全站浮窗共享同一个播放器。
- **本站专属的小工具**：计算器 + 一个读过本站内容的 AI 助手（DeepSeek），入口在左下角工具球。
- **后台只在本机开放**：照片墙上传、发表说说/讨论的接口校验 `Origin`，线上是纯只读站点，不用做登录系统。

## 截图

| 首页 · 日间模式 | 每日选刊 / 关于页动态 |
| --- | --- |
| ![首页日间](docs/screenshots/home-light.webp) | ![关于页](docs/screenshots/about.webp) |

| 归档与探索 | 光影画廊 |
| --- | --- |
| ![归档](docs/screenshots/timeline.webp) | ![照片墙](docs/screenshots/photowall.webp) |

| 云端乐律 | 生活动态 |
| --- | --- |
| ![音乐](docs/screenshots/music.webp) | ![说说](docs/screenshots/moments.webp) |

| 点云战舰 Ying qi-01 | 文章详情 |
| --- | --- |
| ![建模](docs/screenshots/modeling.webp) | ![文章](docs/screenshots/post.webp) |

| 动漫讨论 | 手机端首页 |
| --- | --- |
| ![讨论](docs/screenshots/chatter.webp) | ![手机端](docs/screenshots/mobile-home.webp) |

## 页面一览

| 路径 | 页面 | 主要能力 |
| --- | --- | --- |
| `/` | 首页 | 个人名片、音乐卡、歌词条、文章/讨论轮播、照片墙入口、每日选刊、实时时钟 |
| `/posts/<文件名>` | 文章 | Markdown 渲染、代码高亮、公式、目录自动高亮、推荐阅读 |
| `/timeline` | 归档 | 时间线 / 九宫格双视图、全文搜索、标签筛选 |
| `/photowall` | 照片墙 | 相册「拍立得」堆叠、照片灯箱、按相册名/照片说明搜索、本机上传 |
| `/music` | 音乐馆 | 歌单、歌词滚动、播放模式、音量、搜索曲目 |
| `/moments` | 说说 | 双列瀑布流、九宫格图片、点赞式时间显示、灯箱翻页、本机发布 |
| `/chatter`、`/chatter/<文件名>` | 动漫讨论 | 多列瀑布流、标签/搜索、心情徽章、详情页日历卡 |
| `/modeling` | 建模 | 点云战舰 360° 旋转、舰体侧视扫描、编队雷达、视角遥测 |
| `/friends` | 友链 | 名片墙、一键复制申请格式 / 本站名片 |
| `/about` | 关于 | 自我介绍、全年贡献热力图、全站动态时间轴 |
| `/projects` | 项目 | 项目矩阵、按名称/描述/技术栈搜索 |
| `/api/*` | 接口 | 歌单、arXiv 论文、相册、发表、AI 助手 |

## 技术栈

| 层 | 选型 | 用在哪 |
| --- | --- | --- |
| 框架 | **Next.js 16**（App Router）+ **React 19** | 路由、服务端渲染、接口 |
| 语言 | **TypeScript 5** | 全站 |
| 样式 | **Tailwind CSS 4** + CSS Modules | 原子类布局 + 组件私有样式 |
| 动画 | **framer-motion** + 原生 CSS 动画 | 页面过渡、轮播、转盘物理、展开面板 |
| 图形 | **WebGL / Canvas 2D** | 点云战舰、尾焰、点击水波纹 |
| 内容 | **gray-matter** + **unified**（remark / rehype） | 解析 frontmatter、Markdown → 安全 HTML |
| 代码/公式 | **rehype-highlight** + **KaTeX** | 代码高亮、数学公式 |
| 图标 | **lucide-react** | 界面图标 |
| 外部服务 | 网易云音乐、arXiv、DeepSeek | 音乐、论文雷达、AI 助手 |

## 快速开始

环境：**Node.js ≥ 20.9**（`package.json` 里 Next 16 的要求），推荐 pnpm / npm 都行。

```bash
git clone https://github.com/Yingqi0709/Wang-yingqi-blog.git
cd Wang-yingqi-blog
npm install
npm run dev
```

打开 <http://localhost:3000>。站名、头像、壁纸、弹幕、歌单、社交账号都在 [siteConfig.ts](./siteConfig.ts) 里改。

### 环境变量（可选）

在项目根目录新建 `.env.local`：

```bash
# 想让左下角工具球里的 AI 助手真正回答问题，就填这个；不填也能用（退化为站内导览）
DEEPSEEK_API_KEY="sk-..."
# 选填，默认 deepseek-flash
DEEPSEEK_MODEL="deepseek-flash"
# 选填，友链页展示的本站地址；不填用 siteConfig.publicUrl
NEXT_PUBLIC_SITE_URL="https://your-domain.com"
```

`.env.local` 已被 `.gitignore` 忽略，不会进仓库。

## 目录结构

```
.
├── app/                    页面与接口（文件路径 = 网址）
│   ├── layout.tsx          全站骨架：主题、背景、播放器、桌宠、工具箱
│   ├── page.tsx            首页
│   ├── posts/[slug]/       文章详情
│   ├── timeline/           归档
│   ├── photowall/          照片墙 + 上传表单
│   ├── music/              音乐馆
│   ├── moments/            说说
│   ├── chatter/[slug]/     动漫讨论
│   ├── modeling/           点云战舰（渲染器、编队、HUD）
│   ├── friends/            友链名片墙
│   ├── about/              关于 + 热力图
│   ├── projects/           项目矩阵
│   ├── article-prose.css   正文排版（文章/关于/讨论共用一份）
│   └── api/                歌单、arXiv、相册、发表、AI 助手
├── components/             导航、播放器、特效、卡片、工具箱
├── lib/                    Markdown 渲染、内容读取、日期、相册/发表存储
├── data/                   相册、友链、项目、每日选刊等数据
├── posts/                  文章（Markdown）
├── chatters/               动漫讨论（Markdown）
├── moments/                说说（Markdown）
├── public/                 静态资源：图片、视频、点云模型 end-01.bin
├── docs/screenshots/       README 用的截图
└── siteConfig.ts           全站配置
```

## 写内容

### 文章 / 讨论

在 `posts/`（或 `chatters/`）新建 `文件名.md`，**文件名就是网址**：`posts/hello.md` → `/posts/hello`。

```markdown
---
title: "标题"
date: "2026-12-07"
description: "一句话摘要（列表卡片显示）"
cover: "/photos/cover.png"
tags: ["学习", "算法"]
mood: ""                 # 仅讨论用，如「后会有期」
---

正文从这里开始。支持 GFM 表格、任务列表、`$行内公式$`、代码块和脚注。
```

封面图放 `public/photos/`，路径写 `/photos/xxx.png`。连续空行会真的空出来，代码块里的空行不受影响。

### 说说

在本机打开 `/moments`，点「发表说说」即可（最多 9 张图），会生成 `moments/moment-<uuid>.md` 和配图目录。手写也可以：

```markdown
---
id: "moment-20261207"
date: "2026-12-07T13:45:00.000Z"
location: "江西省 赣州市"
images:
  - "/photos/a.jpg"
---

今天也很开心。
```

### 相册

`data/albums.ts` 里加一项即可；也可以在本机打开 `/photowall` 点「上传照片」，图片会存到 `data/uploaded-albums/`，与手写数组自动合并。

## 为什么线上不能发布

这是刻意的设计：不想为个人博客做一套登录系统，所以把写操作限制在本机。

```ts
// lib/localUpload.ts
isLocalAlbumHost(origin.host) && origin.host === req.headers.get('host')
```

- 页面里的「上传照片 / 发表说说」按钮只在 `localhost` 渲染；
- 接口 `POST /api/albums`、`/api/publications` 在线上直接返回 403。

想在服务器上发内容，就在本地写好 Markdown 再同步文件。

## 常用命令

```bash
npm run dev        # 开发（热更新）
npm run build      # 生产打包，类型错误会直接失败
npm start          # 运行打包产物
npm test           # Markdown 渲染 / XSS 清洗的单元测试
npm run lint       # ESLint
npx tsc --noEmit   # 只做类型检查
```

## 部署

1. 本地 `npm run build` 通过后，把代码同步到服务器（`node_modules`、`.next` 可不传，服务器上重新装）。
2. 在服务器上 `npm install && npm run build`，在宝塔面板把该目录配置为 **Node 项目** 并启动 / 重启。
3. 服务器上同样需要配置 `.env.local`（至少 `DEEPSEEK_API_KEY` 想让 AI 助手可用的话）。

需要一起备份的「内容目录」：`posts/`、`chatters/`、`moments/`、`data/uploaded-albums/`、`data/publication-images/`。

## 交换友链

任何人都可以直接打开[友链页](http://43.143.123.128/friends)：第一张名片是本博客，后面每张名片通向一位博友的站点。

1. 在友链页复制申请格式，把自己的站名、网址、一句话简介、头像链接发到页面上显示的邮箱；
2. 站主确认后在 [data/friends.ts](./data/friends.ts) 里加一项，本地 `npm run dev` 即可预览；
3. 部署后在友链页就能看到新名片。也欢迎把本站加进你的友链。

## 素材与许可

- 建模页 Ying qi-01 的主舰点云来自 [XinghuisamaBlogs](https://github.com/heiehiehi/XinghuisamaBlogs) 的 END-01 模型（`public/media/end-01.bin`），协议 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。本站调整了显示名称与渲染效果，并添加尾焰、僚机与信息屏。
- 站内照片、文章与角色立绘版权归原作者所有，仅供个人展示。
- 代码以 [GPL-3.0](./LICENSE) 开源。
