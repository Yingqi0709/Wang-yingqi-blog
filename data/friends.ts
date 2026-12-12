export type FriendLink = {
  name: string;
  url: string;
  description: string;
  avatar?: string;
};

// 每收录一个博客，就在数组里添加一项；排列顺序就是展示顺序。
export const friendsData: FriendLink[] = [
  // {
  //   name: '朋友的博客',
  //   url: 'https://example.com/',
  //   description: '记录摄影与旅行。',
  //   avatar: 'https://example.com/avatar.jpg',
  // },
];
