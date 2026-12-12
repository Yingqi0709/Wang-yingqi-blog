export type FriendLink = {
  name: string;
  url: string;
  description: string;
  avatar?: string;
};

// 每收录一个博客，就在数组里添加一项；排列顺序就是展示顺序。
export const friendsData: FriendLink[] = [
  {
    name: 'XingHuiSamaの宝藏之地',
    url: 'https://www.xinghuisama.top',
    description: '今天我也要学习吗',
    avatar: 'https://bu.dusays.com/2026/03/24/69c1e38ac1846.jpg',
  },
];
