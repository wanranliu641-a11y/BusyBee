# BusyBee 校园互助平台

打通“实物资产沉淀”与“校园互助流转”的双引擎平台。

- **A 线·实物资产**：宿舍闲置物品先入库、再发布，状态流转闭环
- **B 线·互助任务**：跑腿互助、动态表单、双向确认履约

## 功能

- 手机号 + 密码登录，A/B/C 多用户演示
- 实物资产录入、图片上传、广场瀑布流、分类搜索
- 物品详情、留言问询（发布者看全部，其他用户只看自己）
- 互助任务发布、接单、任务图片、确认图片、任务私聊
- “我的资产”和“我的记录”按当前用户隔离

## 技术栈

- 前端：React + Vite + Tailwind CSS
- 后端：Node.js + Express
- 数据存储：JSON 文件（`server/data.json`）
- 图片存储：本地 `server/uploads/`

## 工具链

- 需求与任务管理：GitHub Issues
- 开发环境：VS Code + Git + GitHub + AI 编程助手
- 测试：Node.js 内置 `node --test`
- CI：GitHub Actions

## AI 工作流

工作流图见 `docs/workflow.png`（可后补）。

1. 需求分析与契约化：自然语言需求转为 Given-When-Then 验收标准
2. 原型与设计：AI 生成 UI 草图与表单结构
3. 实现阶段：VS Code 中 AI 辅助编码，人工审查
4. 版本控制：Conventional Commits + Feature Branch + PR
5. 测试与质量保障：AI 辅助单测 + GitHub Actions

## 本地运行

前端：

```bash
npm install
npm run dev
```

后端：

```bash
cd server
npm install
node index.js
```

默认后端地址 `http://localhost:3000`，前端 `http://localhost:5173`。

## 测试账号

密码均为 `123456`：

- 13800000001（A）
- 13800000002（B）
- 13800000003（C）

## 目录结构

```text
BusyBee2.0/
├── src/                 # 前端
├── server/              # 后端
│   ├── index.js
│   ├── store.js
│   ├── data.json
│   ├── middleware/
│   └── uploads/
├── docs/
├── prompt_contract.md
└── README.md
```