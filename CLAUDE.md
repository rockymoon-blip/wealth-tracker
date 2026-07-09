# Wealth Tracker · 个人资产负债管理

## 项目简介

本地运行的个人财务工具，核心目标是绘制并持续追踪**个人资产负债表**与净资产趋势。

技术形态：单仓单包的 Web 应用，浏览器访问 `http://localhost:5173`，数据完全本地化。

## 技术栈

- **前端**：React 18 + TypeScript + Vite 5
- **UI 库**：Ant Design 5
- **图表**：ECharts（echarts-for-react）
- **路由**：React Router v6
- **状态**：TanStack Query（服务器状态）+ Zustand（本地 UI 状态）
- **后端**：Express 4 + TypeScript（tsx 运行）
- **数据库**：better-sqlite3（同步 API，文件存在 `data/wealth.db`）

## 目录结构

```
src/
├── client/        # React 前端
│   ├── api/       # 后端调用封装
│   ├── components/
│   ├── pages/     # Dashboard / Accounts / Transactions / Settings
│   ├── App.tsx
│   └── main.tsx
├── server/        # Express 后端
│   ├── db/        # SQLite 初始化与查询
│   ├── routes/    # accounts / transactions / summary / backup
│   └── index.ts
└── shared/        # 前后端共享类型
```

## 开发命令

- `npm run dev`：同时启动 Vite（5173）和 Express（3001），日常开发用
- `npm run dev:server` / `npm run dev:web`：单独启动后端 / 前端
- `npm run build`：类型检查 + 打包前端到 `dist/client/`
- `npm run lint` / `npm run format`：ESLint / Prettier

## 数据存储约定

- SQLite 文件路径：`data/wealth.db`（已 gitignore，不入库）
- 备份：通过「设置 → 导出 JSON」一键导出全部数据
- 恢复：通过「设置 → 导入 JSON」从备份恢复

## 数据模型核心枚举

账户 `type` 字段：

| 值 | 含义 | 类别 |
|---|---|---|
| `asset_current` | 流动资产（现金、活期、货基） | 资产 |
| `asset_investment` | 投资资产（股票、基金、债券、加密货币） | 资产 |
| `asset_fixed` | 固定资产（房产、车辆） | 资产 |
| `asset_other` | 其他资产 | 资产 |
| `liability_short` | 短期负债（信用卡、消费贷） | 负债 |
| `liability_long` | 长期负债（房贷、车贷） | 负债 |

## Commit 规范

继承 VibeHub 工作区规范：

- 每完成一个**完整功能模块**并调试通过后 commit，不在半成品状态提交
- 中文 commit message，格式：`feat: xxx` / `fix: xxx` / `refactor: xxx` / `docs: xxx` / `chore: xxx`

## 后续规划（不在 MVP 内）

- 预算与月度收支分析
- 投资行情抓取（股票 / 基金净值自动更新）
- 多币种与汇率换算
- 复式记账（利润表 / 现金流量表）
