import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { siteConfig } from '../siteConfig';

const sections = [
  { title: '博友社区', href: '/community', match: /社区|博友|好友|私[信聊]|留言|注册|登录|发消息|自己的博客/, intro: '在社区注册账号就有自己的博客。打开另一位博友的主页可以加好友、公开留言，成为好友后可以在站内私信。' },
  { title: '友链', href: '/friends', match: /友链|友情链接|交换链接|分享博客/, intro: '友链页可以分享本站地址，或提交自己的站点交换链接。' },
  { title: '关于博主', href: '/about', match: /关于|博主|作者|站长|站主|个人简介|自我介绍/, intro: '本站站主是 ' + siteConfig.authorName + '。' + siteConfig.bio },
  { title: '照片墙', href: '/photowall', match: /照片|摄影|相册|画廊/, intro: '在光影画廊里点开相册，就能看到里面的照片。' },
  { title: '文章归档', href: '/timeline', match: /文章|博客推荐|归档|阅读/, intro: '归档按时间整理了博客文章。' },
  { title: '动漫讨论', href: '/chatter', match: /动漫|番剧|讨论|杂谈/, intro: '动漫讨论里可以查看话题和正文。' },
  { title: '说说', href: '/moments', match: /说说|动态|日常/, intro: '说说里记录了博主的近况和生活瞬间。' },
  { title: '建模', href: '/modeling', match: /建模|战舰|光点模型|帝江号|END-01|Ying\s*qi-01/i, intro: '建模页展示了金色的 Ying qi-01 和三艘冰蓝色僚机。拖动可以旋转视角，两侧信息屏展示舰体点云与护航编队。' },
  { title: '音乐', href: '/music', match: /歌单|音乐|歌曲|听歌/, intro: '去音乐页可以浏览歌单、选歌播放。' },
  { title: '项目', href: '/projects', match: /项目|作品|仓库/, intro: '项目页收录了博主的作品。' },
];

async function publications(folder: 'posts' | 'chatters') {
  const dir = path.join(process.cwd(), folder);
  const files = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return Promise.all(files.filter(f => f.isFile() && f.name.endsWith('.md')).map(async file => {
    const { data } = matter(await readFile(path.join(dir, file.name), 'utf8'));
    const title = String(data.title || file.name.slice(0, -3)).slice(0, 100).replace(/[\[\]\n]/g, ' ');
    const slug = encodeURIComponent(file.name.slice(0, -3));
    return { title, link: '[' + title + '](/' + (folder === 'posts' ? 'posts' : 'chatter') + '/' + slug + ')',
      summary: String(data.description || '').slice(0, 140), time: new Date(data.date || 0).getTime() || 0 };
  }));
}

export async function lookupBlog(question: string) {
  const section = sections.find(item => item.match.test(question));
  const navigation = sections.map(s => '[' + s.title + '](' + s.href + ')').join('、');
  const [articles, chatters] = await Promise.all([publications('posts'), publications('chatters')]);
  const entries = [...articles, ...chatters].sort((a, b) => b.time - a.time);
  const named = entries.find(e => question.toLowerCase().includes(e.title.toLowerCase()));
  const selected = section?.href === '/timeline' ? articles : section?.href === '/chatter' ? chatters : [];
  const recent = selected.sort((a,b) => b.time - a.time).slice(0, 3).map(item => item.link);
  let reply = '可以带你逛逛本站。你想看' + navigation + '中的哪一栏？';
  if (section) reply = section.intro + '\n[' + section.title + '](' + section.href + ')' +
    (recent.length ? '\n最近发布：' + recent.join('、') : '');
  if (named) reply = named.link + (named.summary ? '\n' + named.summary : '');
  const context = [
    siteConfig.title, '站主：' + siteConfig.authorName, siteConfig.bio, navigation,
    ...(named ? [named.link + ' ' + named.summary] : []),
    ...entries.slice(0, 10).map(e => e.link + ' ' + e.summary),
  ].join('\n');
  return { context, reply, matched: Boolean(named || section) };
}
