# Change: 项目初始化与基础框架搭建

## Why
项目需要从零开始搭建，建立Electron + React + TypeScript的基础架构，为后续功能模块开发提供稳定的基础设施。

## What Changes
- 初始化Electron + Vite + React项目结构
- 配置TypeScript、ESLint、Prettier
- 集成Ant Design组件库
- 初始化SQLite数据库和基础表结构
- 创建应用主界面布局（侧边栏 + 内容区）
- 建立主进程/渲染进程IPC通信模式
- 新增 `app-shell` 能力规格

## Impact
- Affected specs: 新增 `app-shell`
- Affected code: 整个项目根目录（新项目初始化）
- Dependencies: Node.js 18+, npm/pnpm

## Out of Scope
- 具体业务功能（Skill管理、测试执行等）
- LLM集成
- 认证功能
