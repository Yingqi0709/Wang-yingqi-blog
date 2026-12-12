import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 纯静态导出会禁用 API 路由，这里保持默认（由 Node 服务端渲染）。
  // output: 'export',

  images: {
    unoptimized: true,
  },

  // 类型错误直接让 build 失败，避免把运行期才炸的问题拖到线上。
  // 提交前可以先跑 `npx tsc --noEmit` 和 `npm test`。
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
