# AI 协作规范（Prompt Contract）

## 1. 目标

本项目使用 AI 辅助开发 BusyBee 校园互助平台，要求 AI 输出必须可运行、字段一致、权限安全，并接受人工审查。

## 2. 全局约束

1. 不擅自修改现有数据字段命名，字段以 `server/data.json` 和现有接口为准。
2. 后端使用 JSON 存储（`server/store.js`），不引入未确认的新依赖。
3. 权限判断必须在后端完成，不能只靠前端隐藏。
4. 前端请求字段必须与后端 JSON 字段一致。
5. 每次改动必须给出验收标准（Given-When-Then）。
6. 图片上传限制 jpg/png/webp，单张不超过 5MB。
7. 每次提交必须符合 Conventional Commits 规范。

## 3. 字段契约

- `users`: id, nickname, dorm, credit_score, phone, password
- `assets`: id, user_id, title, price, category, item_condition, status, img, description
- `posts`: id, asset_id, user_id
- `tasks`: id, type, title, description, reward, publisher, publisher_id, taker_id, status, role, images, confirm_images, confirm_status, reject_reason, reject_images, rejected_at, appeal_reason, appeal_images, appealed_at, appeal_result, appeal_resolve_note, appeal_resolved_at
- `messages`: id, asset_id, user_id, receiver_id, content
- `chats`: id, task_id, sender_id, receiver_id, content, createdAt

## 4. 权限规则

- 留言：物品发布者看全部，其他用户只看自己相关留言。
- 任务私聊：仅发布者和接单者可见，未接单任务不可私聊。
- 我的资产、我的记录：按当前登录用户过滤。
- 不能给自己的物品留言。
- 任务确认中心：仅接单者可上传/删除凭证，仅发布者可确认或拒绝。
- 申诉：仅接单者可发起一次，仅发布者可处理申诉（维持拒绝/重新确认）。

## 5. 测试要求

- 至少 3 个核心逻辑单元测试。
- 每次 PR 必须通过 GitHub Actions。
- 测试文件：`server/tests/business.test.js`。

## 6. 安全要求

- 登录使用手机号 + 密码。
- 前端传 `viewerId`、`sender_id`、`taker_id`、`userId` 仅用于课程演示；生产环境应从 JWT/session 获取。
- 上传文件只允许图片类型，限制大小。