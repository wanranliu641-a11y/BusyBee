// src/config.js
// 后端接口基础地址：
// - 生产环境默认空字符串，走相对路径（同源 / 反向代理）
// - 开发环境默认指向本地后端
// 可通过 VITE_API_BASE_URL 环境变量覆盖
export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? 'http://localhost:3000' : '');
