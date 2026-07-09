# Wealth Tracker

个人资产负债管理工具，本地运行，浏览器访问。

## 快速开始

```bash
npm install
npm run dev
```

打开 `http://localhost:5173` 即可使用。

## 功能

- 资产负债表首页（总资产 / 总负债 / 净资产）
- 账户管理（按类型分组：流动 / 投资 / 固定 / 短期负债 / 长期负债）
- 流水录入（每笔流水自动更新账户余额）
- 净资产趋势图
- 数据 JSON 导入导出（备份恢复）

## 技术栈

React 18 + TypeScript + Vite + Ant Design + ECharts + Express + better-sqlite3

详细架构与约定见 [`CLAUDE.md`](./CLAUDE.md)。
