# Proposal: MCP Server 功能

## 概述
将导入的 API Skills 动态暴露为 MCP (Model Context Protocol) 工具，允许 Claude 等 AI 助手直接调用这些 API。

## 背景
- 用户导入 API 定义后，需要手动测试或编写代码调用
- 通过 MCP 协议，可以让 AI 直接使用这些 API 作为工具
- 支持 Claude Desktop、Claude Code 等 MCP 客户端

## 功能需求

### 1. MCP Server 核心
- 实现 MCP 协议的 stdio 传输层
- 动态从数据库加载 Skills 生成工具定义
- 支持工具调用时执行 HTTP 请求

### 2. 工具生成规则
- Skill name → tool name (转换为 snake_case)
- Skill description → tool description
- Skill parameters → tool input schema (JSON Schema)
- API endpoint + method → 实际 HTTP 调用

### 3. 服务管理
- 应用内启动/停止 MCP Server
- 显示 Server 运行状态
- 生成 Claude Desktop 配置片段

### 4. 配置项
- Base URL 配置（支持多环境）
- 默认 Headers（如 Authorization）
- 请求超时时间

## 技术方案

### 架构
```
┌─────────────────────────────────────────┐
│           Electron App                   │
│  ┌─────────────┐    ┌────────────────┐  │
│  │   Renderer  │    │  Main Process  │  │
│  │  (React UI) │    │                │  │
│  │             │◄──►│  ┌──────────┐  │  │
│  │ - 管理Skills │    │  │ MCP      │  │  │
│  │ - 控制Server │    │  │ Server   │◄─┼──┼── Claude Desktop
│  │ - 查看状态   │    │  │ (stdio)  │  │  │
│  └─────────────┘    │  └──────────┘  │  │
│                     │       │        │  │
│                     │       ▼        │  │
│                     │  ┌──────────┐  │  │
│                     │  │ HTTP     │  │  │
│                     │  │ Client   │──┼──┼──► API Server
│                     │  └──────────┘  │  │
│                     └────────────────┘  │
└─────────────────────────────────────────┘
```

### MCP Server 独立进程方案
由于 Electron 主进程需要处理 UI，MCP Server 作为独立 Node.js 脚本运行：

1. **生成 MCP Server 脚本**
   - 应用启动时/Skills 变更时生成 `mcp-server.js`
   - 脚本包含当前所有 Skills 的工具定义
   - 存放在用户数据目录

2. **配置文件生成**
   - 自动生成 `claude_desktop_config.json` 片段
   - 用户复制到 Claude Desktop 配置

### 依赖
- `@modelcontextprotocol/sdk` - MCP 官方 SDK

## 用户流程

1. 导入 API 定义文件，生成 Skills
2. 配置 Base URL 和 Headers
3. 点击「生成 MCP Server」
4. 复制配置到 Claude Desktop
5. 重启 Claude Desktop
6. 在 Claude 中使用这些 API 工具

## 验收标准

- [ ] Skills 能正确转换为 MCP 工具定义
- [ ] Claude Desktop 能发现并调用这些工具
- [ ] API 请求能正确发送并返回结果
- [ ] 支持带参数的 API 调用
- [ ] 错误能正确传递给 AI

## 风险

1. **安全性**: MCP 工具可执行任意 API 调用，需要用户明确授权
2. **性能**: 大量 Skills 可能影响工具列表加载速度
3. **兼容性**: 需要测试不同 MCP 客户端的兼容性
