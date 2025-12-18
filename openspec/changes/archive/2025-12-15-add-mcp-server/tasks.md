# Tasks: MCP Server 功能实现

## 1. 依赖安装
- [x] 1.1 安装 `@modelcontextprotocol/sdk`

## 2. MCP Server 生成器
- [x] 2.1 创建 Skill → MCP Tool 转换逻辑
- [x] 2.2 实现 JSON Schema 参数生成
- [x] 2.3 实现 MCP Server 脚本模板
- [x] 2.4 实现脚本文件生成服务

## 3. 配置管理
- [x] 3.1 添加 MCP 配置数据模型（baseUrl, headers, timeout）
- [x] 3.2 实现配置持久化
- [x] 3.3 生成 Claude Desktop 配置片段

## 4. IPC 接口
- [x] 4.1 添加 `mcp:generate` 生成 Server 脚本
- [x] 4.2 添加 `mcp:getConfig` 获取配置信息
- [x] 4.3 添加 `mcp:saveConfig` 保存配置

## 5. UI 组件
- [x] 5.1 创建 MCPConfigPanel 组件
- [x] 5.2 实现 Base URL 配置表单
- [x] 5.3 实现 Headers 配置（Key-Value 编辑器）
- [x] 5.4 实现「生成 Server」按钮
- [x] 5.5 实现配置代码展示（可复制）

## 6. 页面集成
- [x] 6.1 在 SettingsPage 添加 MCP 配置区域（作为独立 Tab）

## 7. 验证测试
- [x] 7.1 项目构建成功

## 构建验证
- [x] `npm run build` 成功
