# Wang yingqi 宅男宝藏小屋

这是 Wang yingqi（王瑛淇）的个人博客，用来记录编程学习、动漫讨论、照片和日常生活。站主个人主页见 [GitHub](https://github.com/Yingqi0709) 和 [Gitee](https://gitee.com/Wang-yingqi0709)。

在 VS Code 打开项目目录，在终端运行：

```sh
npm install
npm run dev
```

打开 [本地首页](http://localhost:3000)。站名、站主昵称、头像和社交主页在 [siteConfig.ts](./siteConfig.ts) 中配置。

## 交换友链

任何人都可以直接打开[友链页](http://43.143.123.128/friends)。第一张名片通向 Wang yingqi 的博客首页。点击后面的博友名片，就能访问对方自己的博客。

1. 朋友打开友链页，复制申请格式，把自己的站名、博客首页网址、一句话简介和头像链接发到页面上显示的站主邮箱。朋友也可以把 Wang yingqi 的博客加进自己的友链页。
2. 站主收到邮件、确认网址后，在 [data/friends.ts](./data/friends.ts) 的列表里添加对方的资料。本地运行 `npm run dev` 可以预览新名片。
3. 将改好的文件同步到服务器，在博客项目目录执行 `npm run build`，成功后在宝塔重启这个博客的 Node 项目。朋友再次打开友链页就能看到自己的名片。

## 建模页素材

Ying qi-01 的主舰点云使用 [XinghuisamaBlogs](https://github.com/heiehiehi/XinghuisamaBlogs) 的原始 END-01 模型（`public/media/end-01.bin`），协议为 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。本站调整了显示名称和渲染效果，并添加尾焰、僚机及信息屏。
