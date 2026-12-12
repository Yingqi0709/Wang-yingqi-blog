export type Project = {
  id: string;
  name: string;
  description: string;
  githubUrl: string;
  tags: string[];
};

export const projectsData: Project[] = [
  {
    "id": "proj_1775049332705",
    "name": "MyCode",
    "githubUrl": "https://github.com/Yingqi0709/MyCode",
    "description": "我为高校实验室设备共享平台 LERMS 制作的登录页。黑白玻璃表单背后是缓缓流动的光带和三层视差星尘，点选学生、教师或两类管理员，就能体验对应角色的登录流程。",
    "tags": ["Vue 3", "Vite", "Element Plus", "Canvas"]
  },
  {
    "id": "wang-yingqi-blog",
    "name": "Wang-yingqi-blog",
    "githubUrl": "https://github.com/Yingqi0709/Wang-yingqi-blog",
    "description": "这个博客的源码。我在这里写学习笔记和动漫讨论，用照片墙和说说记录日常。仓库里还有音乐播放器，以及可以拖动旋转的 Ying qi-01 点云战舰。",
    "tags": ["Next.js", "React", "TypeScript", "Tailwind CSS"]
  },
];
