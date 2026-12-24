# BusyBee 软件设计文档

## 1. 系统架构

BusyBee 采用前后端分离架构。前端是 React 19 + Vite + Tailwind CSS 的手机 App 样式 Web 应用，后端是 Node.js + Express 5，数据使用本地 JSON 文件存储，图片通过 multer 上传到 `server/uploads` 并通过 `/uploads` 静态访问。

部署结构：浏览器访问 Nginx 80 端口，Nginx 托管前端构建产物 `dist/`，并把 `/api/` 和 `/uploads/` 反向代理到本机 `127.0.0.1:3000` 的 Node 后端；后端由 PM2 管理并设置开机自启。

架构关系可以描述为：浏览器 → Nginx 80 → 静态 dist 或反代 3000 → Express → store.js → data.json 与 uploads 目录。

## 2. 模块职责

### 前端
- `src/App.jsx`：底部 Tab 切换（广场、社区、发布、我的）和页面状态管理
- `src/config.js`：统一导出 `BASE_URL`。开发环境默认 `http://localhost:3000`；生产构建为空字符串，走相对路径由 Nginx 反代；可通过 `VITE_API_BASE_URL` 覆盖
- `src/pages/Plaza.jsx`：广场物品列表、搜索、分类筛选
- `src/pages/ItemDetail.jsx`：物品详情与留言
- `src/pages/AssetAdd.jsx`：录入资产、上传图片、选择仅存资产库或发布到广场
- `src/pages/community/CommunityHome.jsx`：任务大厅、分类筛选
- `src/pages/community/PublishTask.jsx`：发布互助任务、上传图片
- `src/pages/community/TaskDetail.jsx`：任务详情、图片展示、接单、私聊入口
- `src/pages/community/TaskConfirm.jsx`：任务确认中心、确认/拒绝/申诉处理
- `src/pages/community/TaskAppeal.jsx`：接单者申诉页面
- `src/pages/community/TaskChat.jsx`：任务私聊
- `src/pages/Mine.jsx`：登录、昵称修改、我的资产、我发布的、我接的单、从我的进入任务详情

### 后端
- `server/index.js`：Express 路由、参数校验、权限校验、文件上传、静态资源
- `server/store.js`：JSON 读写、原子写入、自动补齐缺失表、从 `data.example.json` 初始化 `data.json`
- `server/data.example.json`：示例数据与测试账号
- `server/data.json`：运行时数据，已被 `.gitignore` 忽略
- `server/uploads/`：上传图片目录，已被 `.gitignore` 忽略

## 3. 数据模型

- `users`：id、phone、password、nickname、dorm、credit_score
- `assets`：id、user_id、title、description、price、category、item_condition、location、img、status、createdAt
- `posts`：id、asset_id、user_id、status、createdAt
- `tasks`：id、type、title、description、reward、publisher、publisher_id、status、taker_id、images、confirm_images、confirm_status、reject_reason、reject_images、rejected_at、appeal_reason、appeal_images、appealed_at、appeal_result、appeal_resolve_note、appeal_resolved_at、createdAt、unread_count
- `messages`：id、asset_id、sender_id、receiver_id、content、createdAt
- `chats`：id、task_id、sender_id、receiver_id、content、is_read、createdAt

## 4. 接口说明

### 登录与用户
- `POST /api/login`：手机号 + 密码登录
- `GET /api/user/info?userId=`：用户信息，不返回密码
- `POST /api/user/nickname`：修改昵称

### 广场与资产
- `GET /api/plaza`：已发布物品列表，支持分类与关键词
- `GET /api/items/:id`：物品详情
- `GET /api/assets?userId=`：我的资产列表
- `POST /api/assets`：创建资产，支持图片上传
- `PUT /api/assets/:id`：更新资产状态或信息
- `DELETE /api/assets/:id`：删除资产并清理关联 Post

### 留言
- `GET /api/messages/:assetId?viewerId=`：按权限返回留言
- `POST /api/messages`：发送留言

### 任务
- `GET /api/tasks`：任务列表，支持分类筛选
- `POST /api/tasks`：发布任务，支持图片上传
- `GET /api/tasks/:id`：任务详情
- `POST /api/tasks/:id/accept`：接单
- `GET /api/my/records?userId=`：我发布的、我接的单

### 任务确认与申诉
- `POST /api/tasks/:id/confirm`：确认完成
- `POST /api/tasks/:id/reject`：拒绝并填写理由
- `POST /api/tasks/:id/appeal`：接单者申诉
- `POST /api/tasks/:id/appeal/resolve`：发布者处理申诉

### 私聊与未读
- `GET /api/tasks/:id/chats?viewerId=`：获取任务私聊
- `POST /api/tasks/:id/chats`：发送私聊
- `POST /api/tasks/:id/chats/read`：标记已读
- 任务列表与我的记录返回 `unread_count`

## 5. 权限与隔离设计

- 登录：手机号与密码校验，会话信息保存在 localStorage
- 留言：物品主人可见全部；发送者仅见与自己相关的留言；无关用户不可见
- 私聊：仅任务发布者和接单者可见与发送；任务未接单时不允许私聊；无关用户后端拒绝
- 接单：发布者不能接自己的单；已被接单的任务不可重复接单
- 拒绝申诉：仅发布者可拒绝和处理申诉，仅接单者可申诉，且限制一次
- 未读：按 receiver_id 计算，进入聊天页拉取消息后标记已读

## 6. 部署设计

- 前端：`npm run build` 生成 `dist/`
- 后端：`server` 目录执行 `npm install`，PM2 执行 `pm2 start index.js --name busybee-api`
- Nginx：80 端口托管 `dist`，反代 `/api/` 与 `/uploads/` 到 `127.0.0.1:3000`
- 数据：`server/data.json` 首次启动时从 `server/data.example.json` 复制
- 图片：`server/uploads/` 保存上传文件，演示图片需手动上传到服务器
- 安全组：放行 TCP 80
