# Wang yingqi 宅男宝藏小屋

这是 Wang yingqi（王瑛淇）的个人博客，用来记录编程学习、动漫讨论、照片和日常生活。站主个人主页见 [GitHub](https://github.com/Yingqi0709) 和 [Gitee](https://gitee.com/Wang-yingqi0709)。

在 VS Code 打开项目目录，在终端运行：

```sh
npm install
npm run dev
```

打开 [本地首页](http://localhost:3000)。站名、站主昵称、头像和社交主页在 [siteConfig.ts](./siteConfig.ts) 中配置。

把[博客首页](http://43.143.123.128/)发给朋友即可访问。首页名片上的「加我好友」会打开[友链页](http://43.143.123.128/friends)：访客可以复制 QQ 或微信号，到对应应用搜索并发送好友申请。页面还可复制首页和友链页链接，或展开二维码，用手机扫码访问博客。

有自己博客的访客可以点「申请友链」，提交站名、简介和网址，头像选填。站主在 `/friends/manage` 使用该部署环境中配置的 `FRIENDS_ADMIN_KEY` 审核。通过后，访客的站点会出现在友链页；QQ 和微信的好友申请由站主在各自应用里处理。

分享地址默认取 [siteConfig.ts](./siteConfig.ts) 中的 `publicUrl`。更换域名时可以修改该字段，也可以设置 `NEXT_PUBLIC_SITE_URL` 后重新构建。

## 建模页素材

Ying qi-01 的主舰点云使用 [XinghuisamaBlogs](https://github.com/heiehiehi/XinghuisamaBlogs) 的原始 END-01 模型（`public/media/end-01.bin`），协议为 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。本站调整了显示名称和渲染效果，并添加尾焰、僚机及信息屏。
