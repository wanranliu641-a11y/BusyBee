# BusyBee 校园互助平台软件开发工作流

本文档说明 BusyBee 项目在 AI 辅助下从需求到交付的完整工作流。项目采用前后端分离架构：前端 React 19 + Vite + Tailwind CSS，后端 Node.js + Express 5，数据使用本地 JSON 文件存储，图片通过 multer 上传到 server/uploads，前端构建产物由 Nginx 托管，后端由 PM2 管理，部署在阿里云 ECS。

## 1. 需求分析

**输入**
- 课程作业要求与评分标准
- 小组成员对校园闲置交易与社区任务互助场景的讨论
- 已有项目代码和功能列表
- 用户反馈与测试中发现的问题

**操作**
- 明确项目定位：校园闲置交易 + 社区任务互助
- 划分功能范围与边界：广场、社区任务、发布、我的、图片上传、私聊、未读提示、拒绝与申诉
- 用 Given-When-Then 格式编写验收标准，记录在 `docs/requirements.md`
- 将需求拆成 GitHub Issues，放入 Projects 看板管理状态
- 需求变化时更新规格和 Issue，例如后端从 MySQL 迁移到 JSON 存储、增加任务私聊与未读提示、增加拒绝申诉流程

**输出**
- `docs/requirements.md`
- GitHub Issues（需求条目、缺陷条目）
- Projects 看板 `BusyBee 开发看板`

**验收条件**
- 每个核心功能都有明确的功能描述、边界和验收标准
- Issue 能对应到具体功能或缺陷
- 需求变更在文档或 Issue 中有记录

**工具衔接**
- GitHub Issues 作为需求池，Projects 看板跟踪 Todo / In Progress / Done
- PR 描述中使用 `Closes #编号` 关联 Issue，合并后自动关闭
- 需求确认后再进入设计与编码，避免 AI 直接凭空实现

## 2. 软件设计

**输入**
- `docs/requirements.md` 与验收标准
- 已有前端页面结构与后端接口

**操作**
- 设计系统架构：React 前端、Express 后端、JSON 文件存储、`/uploads` 静态资源、Nginx 反向代理、PM2 进程管理
- 划分模块职责：
  - 前端：Plaza、ItemDetail、AssetAdd、CommunityHome、PublishTask、TaskDetail、TaskConfirm、TaskAppeal、TaskChat、Mine
  - 后端：`server/index.js` 路由、`server/store.js` JSON 读写与原子写入
- 设计接口：`/api/login`、`/api/user/info`、`/api/plaza`、`/api/assets`、`/api/tasks`、`/api/messages`、任务私聊与未读、拒绝与申诉接口
- 设计数据模型：users、assets、posts、tasks、messages、chats
- 约定前端请求地址：`src/config.js` 导出 `BASE_URL`，开发环境走 `http://localhost:3000`，生产环境走相对路径由 Nginx 反代
- 绘制架构图和模块关系图

**输出**
- `docs/design.md`
- 架构图（如 `docs/design.png` 或 `docs/workflow.png`）

**验收条件**
- 模块边界清晰，页面职责与接口职责对应
- 接口路径、参数和返回结构在文档与代码中一致
- 数据模型覆盖现有 JSON 字段
- 部署方式明确：Nginx 托管 dist、反代 `/api` 与 `/uploads`，PM2 启动后端

**工具衔接**
- 使用 draw.io / Excalidraw 绘制架构图，导出 PNG 放入 `docs/`
- 设计文档与代码同仓库，便于 PR 审查时核对

## 3. 编码实现

**输入**
- 设计文档、Issue 和验收标准

**操作**
- 使用 Trae AI 辅助生成和修改代码，人工负责审核
- 提示词要求写清目标、约束、验收标准，例如：
  - 把后端从 MySQL 改为 JSON 文件存储，保持接口路径和返回结构不变
  - 修复社区任务分类筛选映射不一致
  - 为任务私聊增加未读提示
  - 优化任务详情与确认页布局
- AI 生成后人工检查：接口兼容、权限校验、数据结构、前端布局、是否误提交敏感文件
- 按 Conventional Commits 规范提交，例如 `feat(community): ...`、`fix(community): ...`、`docs: ...`
- 小步提交，避免一次提交过大

**输出**
- 前端 `src/` 代码
- 后端 `server/` 代码
- 测试与示例数据
- 规范 commit 记录

**验收条件**
- 本地 `npm run dev` 前后端可运行
- 核心功能接口返回正常
- 不提交 `server/data.json`、`server/uploads/`、`.env` 等运行或敏感文件
- 前端构建 `npm run build` 通过

**工具衔接**
- Trae AI 负责生成初稿、重构、补测试和文档
- 人工通过 GitHub Desktop 检查 Changes、填写 Summary、提交
- 关键提示词记录在 `docs/ai-collaboration.md`

## 4. 版本管理

**输入**
- 本地工作区改动

**操作**
- 从 `master` 创建特性分支，例如 `feat/community-ui-and-task-images`、`feat/deploy-api-base-url`
- 在分支上提交改动，使用 Conventional Commits
- 通过 GitHub Desktop Publish 分支
- 在 GitHub 网页创建 Pull Request，base 为 `master`，compare 为特性分支
- PR 描述说明改动内容、AI 贡献比例、关联 Issue
- 审查后 Merge pull request，并删除已合并分支
- 本地切回 `master`，Fetch/Pull 同步

**输出**
- 分支记录
- Commits 历史
- Pull Request 记录及合并记录

**验收条件**
- 至少一次特性分支通过 PR 合并到 `master`
- Commit 信息规范、粒度合理
- PR 能对应到 Issue，描述清楚
- 敏感文件未进入版本库

**工具衔接**
- Git + GitHub Desktop + GitHub Pull Requests
- PR 作为代码审查和合并入口，避免直接推 master

## 5. 软件测试

**输入**
- 功能实现、验收标准、示例数据

**操作**
- 后端测试：
  - 登录校验：正确账号密码成功，错误密码返回 401，缺参返回 400
  - JSON 存储读写与原子写入
  - 广场筛选：分类、关键词、状态过滤
  - 资产 CRUD 与发布联动 Post
  - 任务发布、分类筛选、接单、“我发布的/我接的单”
  - 留言隐私隔离：主人可见全部、发送者仅见相关、无关用户不可见
  - 私聊权限与未读计数
  - 拒绝与申诉状态流转
- 前端功能测试：广场、社区、发布、我的、任务详情、任务确认、任务聊天、图片上传
- 记录测试用例、预期、实际结果和是否通过
- 使用测试账号 `13800000001 / 13800000002 / 13800000003`，密码 `123456`

**输出**
- 测试用例清单
- 测试报告 `docs/testing.md`
- 自动化测试结果

**验收条件**
- 核心逻辑测试通过
- 关键流程手工验证通过
- 测试数据覆盖不同角色和权限场景
- 发现缺陷后记录 Issue，修复后复测

**工具衔接**
- 测试脚本与 `data.example.json` 配合
- 测试报告与 CI 结果对应

## 6. 质量保障

**输入**
- 提交、PR、测试结果、Issue

**操作**
- 配置 GitHub Actions CI，在 push 和 pull_request 时运行依赖安装、lint、测试、前端构建
- PR 合并前确认 CI 绿灯
- 使用 Issues 跟踪缺陷，修复后关闭
- 人工审查重点：接口兼容、权限校验、数据一致性、是否误提交运行文件
- 部署后通过浏览器和 curl 验证 `/api` 与 `/uploads` 反代

**输出**
- GitHub Actions 运行记录
- Issue 缺陷与修复记录
- PR 审查意见与处理结果

**验收条件**
- CI 工作流能成功运行并显示绿灯
- 缺陷有记录、有修复、有验证
- 部署环境可访问 `http://47.117.141.65`

**工具衔接**
- GitHub Actions 自动执行质量检查
- Issues + Projects 跟踪缺陷状态

## 7. 软件交付

**输入**
- 通过测试的代码与构建产物

**操作**
- 前端 `npm run build` 生成 `dist/`
- 后端 `npm install` 安装依赖，使用 PM2 启动 `server/index.js`
- 配置 Nginx：托管 `dist/`，反代 `/api/` 和 `/uploads/` 到 `127.0.0.1:3000`
- 阿里云安全组放行 80 端口
- 上传示例图片到服务器 `server/uploads/`
- 编写 README：项目简介、技术栈、安装启动、测试账号、部署说明、局域网/公网访问方式

**输出**
- 可访问地址：`http://47.117.141.65`
- `README.md` 安装、部署和使用说明
- GitHub 公开仓库

**验收条件**
- 浏览器可访问 BusyBee 页面
- 测试账号可登录
- 广场、社区、发布、我的、私聊、图片上传可用
- 按 README 步骤可在新环境复现部署

**工具衔接**
- GitHub 仓库作为交付载体
- 阿里云 ECS + Nginx + PM2 作为运行环境
- Actions 记录与文档作为过程性交付物
