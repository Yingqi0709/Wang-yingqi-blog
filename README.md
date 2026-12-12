# Wang yingqi 宅男宝藏小屋

这是 Wang yingqi（王瑛淇）的个人博客，用来记录编程学习、动漫讨论、照片和日常生活。站主个人主页见 [GitHub](https://github.com/Yingqi0709) 和 [Gitee](https://gitee.com/Wang-yingqi0709)。

在 VS Code 打开项目目录，在终端运行：

```sh
npm install
npm run dev
```

打开 [本地首页](http://localhost:3000)。站名、站主昵称、头像和社交主页在 [siteConfig.ts](./siteConfig.ts) 中配置。

## 博友社区

从首页导航点「社区」，或直接分享 `/community`。每位访客都可以注册账号，注册后就有自己的公开博客 `/community/账号`。在自己的主页可以改昵称、写简介、发表文章，点「复制主页链接」就能邀请朋友来访。

打开对方的主页可以写公开留言，也可以发送好友申请。对方登录社区后可以接受或拒绝。接受后，双方可以从社区的好友列表或对方主页进入私信。未登录的访客也能阅读公开文章和留言。

站主的社区账号预留为 `yingqi`。首次注册时打开 `/community?mode=register&handle=yingqi`，输入自己设置的账号密码和服务器已有的 `FRIENDS_ADMIN_KEY` 完成认领。若还没有配置管理密钥，在宝塔博客 Node 项目的环境变量或项目根目录的 `.env.local` 设置 `FRIENDS_ADMIN_KEY`，使用自己生成的随机值，重启博客进程。以后登录只需账号密码，朋友注册其他账号也无需管理密钥。

宝塔更新时，把社区更新包解压到现有项目中与 `package.json` 同一层。在该目录执行 `npm ci`、`npm run build`，成功后重启对应的 Node 项目。账号、文章、留言和私信默认保存在 `manager_data/community/`。更新时保留 `manager_data` 和 `.env.local`，备份本地 SQLite 数据时先停止博客进程，再复制整个数据目录。公网开放注册、登录和私信时请为博客启用 HTTPS，保护传输中的密码和消息。

## 友链名片墙

打开导航里的「友链」可看到「云端引力」名片墙。第一张始终是站主 `yingqi`，点击可访问站主主页。社区成员注册后会出现在后面的卡片上，昵称和简介可以在「我的博客 → 编辑个人资料」中修改。

有独立站点的访客可以在 `/friends` 点「申请友链」，提交站名、简介和网址，头像选填。站主在 `/friends/manage` 使用服务器配置的 `FRIENDS_ADMIN_KEY` 审核。通过后，对方的站点会出现在友链页。

分享地址默认取 [siteConfig.ts](./siteConfig.ts) 中的 `publicUrl`。更换域名时可以修改该字段，也可以设置 `NEXT_PUBLIC_SITE_URL` 后重新构建。

## 建模页素材

Ying qi-01 的主舰点云使用 [XinghuisamaBlogs](https://github.com/heiehiehi/XinghuisamaBlogs) 的原始 END-01 模型（`public/media/end-01.bin`），协议为 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。本站调整了显示名称和渲染效果，并添加尾焰、僚机及信息屏。
