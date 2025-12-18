# Project Context

## Purpose
基于LLM的智能API自动化测试工具，面向QA团队，通过自然语言描述测试场景，自动执行API测试并验证结果。

目标系统：cookbook.remarkablefoods.net（企业内部菜谱管理系统）

## Tech Stack
- **前端**: React 18 + TypeScript
- **桌面框架**: Electron
- **UI组件**: Ant Design 5.x
- **状态管理**: Zustand
- **本地存储**: SQLite (better-sqlite3)
- **LLM集成**: 支持多Provider (OpenAI, Claude, 本地模型)
- **HTTP客户端**: Axios
- **构建工具**: Vite + electron-builder

## Project Conventions

### Code Style
- 使用TypeScript strict模式
- 使用ESLint + Prettier
- 组件使用函数式组件 + Hooks
- 文件命名: kebab-case (components/skill-editor.tsx)
- 类型定义: PascalCase (interface SkillDefinition)

### Architecture Patterns
- 主进程/渲染进程分离 (Electron IPC)
- 领域驱动设计 (Skill, TestCase, Execution 为核心领域)
- Repository模式访问SQLite
- 状态管理采用Zustand stores

### Testing Strategy
- 单元测试: Vitest
- E2E测试: Playwright
- 核心逻辑覆盖率 > 80%

### Git Workflow
- main: 稳定发布分支
- feature/*: 功能开发
- Commit格式: `type(scope): description`
- Types: feat, fix, docs, refactor, test, chore

## Domain Context

### 核心概念

**API（API定义）**
- 对单个API端点的封装
- 包含业务描述，让LLM理解其用途
- 定义输入参数、响应结构、成功标准
- 支持从OpenAPI文档导入，可过滤选择需要的API

**TestCase（测试用例）**
- 由多个Step组成的测试场景
- 每个Step调用一个API并定义断言
- 步骤间可通过变量传递上下文数据
- 支持AI智能生成测试用例

**Execution（执行）**
- 测试用例的一次运行实例
- 记录每步的请求/响应/断言结果
- 断言保持不可变性，结果展示真实期望值和实际值

**Environment（环境）**
- 目标系统的配置（URL、认证信息）
- LLM配置独立管理（支持OpenAI、Claude、Google AI）

### 业务流程
1. 导入OpenAPI文档 → 过滤选择API → 生成API定义
2. QA补充业务描述 → 完善API定义
3. AI生成测试用例 或 手动编写测试用例
4. 执行测试用例 → 调用API → 验证断言 → 记录结果
5. 查看执行历史 → 分析测试报告

## Important Constraints
- 本地运行，API Key不经过第三方服务器
- 支持Windows 10+ 和 macOS 12+
- 离线模式下基础功能可用（无LLM辅助）
- 测试数据不持久化敏感信息

## External Dependencies
- **目标系统**: cookbook.remarkablefoods.net
- **LLM Providers**: OpenAI API, Anthropic API, Ollama (本地)
- **认证**: 待确认（JWT/Cookie/API Key）
