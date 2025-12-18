# Design: 项目基础架构

## Context
这是一个全新的Electron桌面应用项目，目标用户是QA工程师。需要建立清晰的项目结构，支持后续功能模块的增量开发。

## Goals
- 建立清晰、可维护的项目结构
- 实现主进程与渲染进程的安全通信
- 提供本地数据持久化能力
- 支持Windows和macOS双平台

## Non-Goals
- 不实现具体业务功能
- 不引入复杂的状态管理模式
- 不做过度的性能优化

## Decisions

### 项目结构
```
src/
├── main/                    # Electron主进程
│   ├── index.ts             # 入口
│   ├── window.ts            # 窗口管理
│   ├── ipc/                  # IPC处理器
│   │   └── index.ts
│   └── database/            # SQLite服务
│       ├── index.ts
│       ├── migrations/
│       └── repositories/
├── preload/                 # Preload脚本
│   └── index.ts
├── renderer/                # React渲染进程
│   ├── main.tsx             # React入口
│   ├── App.tsx
│   ├── components/          # 通用组件
│   ├── pages/               # 页面组件
│   ├── stores/              # Zustand stores
│   ├── hooks/               # 自定义hooks
│   └── services/            # IPC客户端封装
└── shared/                  # 主进程/渲染进程共享类型
    └── types/
```

**Rationale**: 按进程分离代码，shared目录存放类型定义避免重复。

### IPC通信模式
采用 contextBridge + preload 模式，不暴露整个ipcRenderer。

```typescript
// preload/index.ts
contextBridge.exposeInMainWorld('api', {
  db: {
    query: (sql: string, params?: any[]) => ipcRenderer.invoke('db:query', sql, params),
    execute: (sql: string, params?: any[]) => ipcRenderer.invoke('db:execute', sql, params),
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: any) => ipcRenderer.invoke('settings:set', key, value),
  }
})
```

**Rationale**: 安全性考虑，只暴露必要的API，避免渲染进程直接访问Node.js。

### 数据库设计
使用SQLite + better-sqlite3，同步API简化代码。

**基础表结构**:
```sql
-- 应用设置
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at INTEGER
);

-- Skills定义（预留）
CREATE TABLE skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT,
  definition TEXT,  -- JSON存储完整定义
  created_at INTEGER,
  updated_at INTEGER
);

-- 测试用例（预留）
CREATE TABLE test_cases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  steps TEXT,       -- JSON存储步骤
  tags TEXT,        -- JSON数组
  created_at INTEGER,
  updated_at INTEGER
);

-- 执行记录（预留）
CREATE TABLE executions (
  id TEXT PRIMARY KEY,
  test_case_id TEXT,
  environment TEXT,
  status TEXT,
  result TEXT,      -- JSON存储详细结果
  started_at INTEGER,
  finished_at INTEGER
);
```

**Rationale**: SQLite轻量、无需额外服务，better-sqlite3同步API更易使用。

### 状态管理
使用Zustand，按领域拆分store：
- `useAppStore` - 全局应用状态（当前环境、侧边栏折叠等）
- `useSkillStore` - Skill相关状态（后续实现）
- `useTestStore` - 测试用例状态（后续实现）

**Rationale**: Zustand轻量、无boilerplate，适合中小型应用。

## Risks / Trade-offs
| Risk | Mitigation |
|------|------------|
| better-sqlite3需要native rebuild | 使用electron-rebuild自动处理 |
| 双平台打包配置复杂 | 使用electron-builder统一配置 |

## Open Questions
- 是否需要支持数据库加密？（敏感数据如API Key）
