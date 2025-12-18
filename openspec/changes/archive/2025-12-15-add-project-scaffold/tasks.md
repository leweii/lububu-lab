# Tasks: 项目初始化

## 1. 项目结构初始化
- [x] 1.1 使用Vite创建React + TypeScript项目
- [x] 1.2 集成Electron (手动配置)
- [x] 1.3 配置TypeScript strict模式
- [x] 1.4 配置ESLint + Prettier

## 2. 依赖安装与配置
- [x] 2.1 安装Ant Design并配置主题
- [x] 2.2 安装Zustand状态管理
- [x] 2.3 安装sql.js用于本地存储（替代better-sqlite3以避免native编译问题）
- [x] 2.4 配置electron-builder打包

## 3. 数据库初始化
- [x] 3.1 创建数据库初始化脚本
- [x] 3.2 定义基础表结构（settings, skills, test_cases, executions）
- [x] 3.3 实现数据库迁移机制

## 4. 主进程开发
- [x] 4.1 创建Electron主进程入口
- [x] 4.2 实现窗口管理（创建、最小化、关闭）
- [x] 4.3 设置IPC通道注册机制
- [x] 4.4 实现数据库服务（通过IPC暴露给渲染进程）

## 5. 渲染进程开发
- [x] 5.1 创建应用主布局组件（Layout）
- [x] 5.2 实现侧边栏导航（Skills、TestCases、Executions、Settings）
- [x] 5.3 创建空白占位页面
- [x] 5.4 配置React Router路由

## 6. IPC通信层
- [x] 6.1 定义IPC通道类型（TypeScript）
- [x] 6.2 实现preload脚本暴露安全API
- [x] 6.3 创建渲染进程IPC客户端封装

## 7. 验证与测试
- [x] 7.1 配置Vitest测试环境
- [x] 7.2 验证开发模式热重载 (Vite server正常启动)
- [x] 7.3 验证完整构建流程 (main/preload/renderer全部构建成功)
- [x] 7.4 数据库读写功能已实现（待Electron运行时验证）
