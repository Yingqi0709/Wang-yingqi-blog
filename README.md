# Wang yingqi 宅男宝藏小屋

这是 Wang yingqi（王瑛淇）的个人博客，用来记录编程学习、动漫讨论、照片和日常生活。站主个人主页见 [GitHub](https://github.com/Yingqi0709) 和 [Gitee](https://gitee.com/Wang-yingqi0709)。

在 VS Code 打开项目目录，在终端运行：

```sh
npm install
npm run dev
```

打开 [本地首页](http://localhost:3000)。站名、站主昵称、头像和社交主页在 [siteConfig.ts](./siteConfig.ts) 中配置。

## 友链里的博友社区

把 `/friends` 分享给朋友。已有账号可以直接登录，第一次来可以点「注册」创建账号。登录或注册成功后进入名片墙。打开别人分享的博友主页或私信链接，也需要先登录。

在名片墙点开对方的主页，可以读文章、留言、发送好友申请。对方在「好友申请」里接受后，双方就可以从「我的好友」发私信，在「收件箱」看回复。

站主使用 `Wangyingqi` 登录。服务器首次使用私有配置 `manager_data/community-owner.json` 初始化站主凭据；旧版 `yingqi` 账号的文章和好友关系一同迁移。该文件放在项目的私有数据目录，更新代码时与数据库一起保管。

宝塔更新时，把社区更新包解压到现有项目中与 `package.json` 同一层。在该目录执行 `npm ci`、`npm run build`，成功后重启对应的 Node 项目。账号、文章、留言和私信默认保存在 `manager_data/community/`。更新时保留 `manager_data` 和 `.env.local`，备份本地 SQLite 数据时先停止博客进程，再复制整个数据目录。公网开放注册、登录和私信时请为博客启用 HTTPS，保护传输中的密码和消息。

## 友链名片墙

打开导航里的「友链」并登录后即可看到「云端引力」名片墙。第一张始终是站主 `Wangyingqi`，点击可访问站主主页。社区成员注册后会出现在后面的卡片上，昵称和简介可以在「我的博客 → 编辑个人资料」中修改。

有独立站点的访客可以在 `/friends` 点「申请友链」，提交站名、简介和网址，头像选填。站主在 `/friends/manage` 使用服务器配置的 `FRIENDS_ADMIN_KEY` 审核。通过后，对方的站点会出现在友链页。

分享地址默认取 [siteConfig.ts](./siteConfig.ts) 中的 `publicUrl`。更换域名时可以修改该字段，也可以设置 `NEXT_PUBLIC_SITE_URL` 后重新构建。

## 建模页素材

Ying qi-01 的主舰点云使用 [XinghuisamaBlogs](https://github.com/heiehiehi/XinghuisamaBlogs) 的原始 END-01 模型（`public/media/end-01.bin`），协议为 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。本站调整了显示名称和渲染效果，并添加尾焰、僚机及信息屏。
