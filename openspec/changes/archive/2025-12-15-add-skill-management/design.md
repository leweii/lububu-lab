# Design: Skill管理功能

## Context
Skill是对API端点的封装，包含业务描述让LLM能够理解其用途。需要实现完整的管理界面，支持从OpenAPI 3.0.0文件导入。

## Goals
- 支持多格式API定义导入（OpenAPI 3.0.x、Swagger 2.0、Postman Collection、cURL）
- 提供直观的Skill列表和编辑界面
- 支持分类组织和筛选
- 支持Skill连通性测试

## Non-Goals
- 不实现LLM辅助功能
- 不实现Skill版本控制
- 不实现Skill导出

## Decisions

### Skill数据结构
```typescript
interface SkillDefinition {
  id: string
  name: string
  description: string        // 业务描述，供LLM理解
  category: string | null
  api: {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
    endpoint: string         // 如 /api/v1/recipes/{id}
    headers?: Record<string, string>
  }
  parameters: SkillParameter[]
  response: {
    successCodes: number[]   // 如 [200, 201]
    keyFields: string[]      // 关键响应字段
  }
  createdAt: number
  updatedAt: number
}

interface SkillParameter {
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  required: boolean
  description: string
  in: 'path' | 'query' | 'header' | 'body'
  default?: unknown
}
```

**Rationale**: 结构化存储便于LLM理解和参数提取，同时保持与OpenAPI的映射关系。

### 多格式解析策略
```
用户上传文件/粘贴cURL
         ↓
    格式自动检测
    ┌────────────────────────────────────────┐
    │ openapi: "3.0.x" → OpenAPI 3.0 解析器  │
    │ swagger: "2.0"   → Swagger 2.0 解析器  │
    │ info.schema: "https://schema.getpostman.com" → Postman解析器 │
    │ 以 "curl " 开头   → cURL解析器          │
    └────────────────────────────────────────┘
         ↓
    统一转换为 Skill 骨架
         ↓
    用户预览确认（可勾选）
         ↓
    批量保存
```

### 各格式解析细节

**OpenAPI 3.0.x**
- paths → 端点列表
- components/schemas → 参数类型定义
- operationId → Skill name
- summary/description → Skill description

**Swagger 2.0**
- paths → 端点列表
- definitions → 参数类型定义（类似components/schemas）
- 其他字段映射与OpenAPI 3.0相同

**Postman Collection v2.x**
- item[] → 请求列表（支持嵌套文件夹）
- request.url → endpoint
- request.method → HTTP method
- request.header → headers
- request.body → parameters (body)
- name → Skill name

**cURL命令**
- 解析URL提取endpoint
- -X/--request → method
- -H/--header → headers
- -d/--data → body parameters
- 支持多行cURL（以\换行）

**Rationale**: 统一的骨架格式确保后续处理一致性，先预览后导入让用户有机会调整。

### 页面布局
```
┌─────────────────────────────────────────────────────────┐
│ Skills                           [导入API] [+ 新建]     │
├───────────────┬─────────────────────────────────────────┤
│               │                                         │
│  分类侧边栏    │           Skill列表                     │
│  ──────────   │  ┌────────────────────────────────────┐ │
│  全部 (12)    │  │ [GET] /api/recipes                 │ │
│  菜谱 (5)     │  │ 获取菜谱列表                        │ │
│  用户 (3)     │  │ [菜谱] [缺少描述⚠️]                  │ │
│  订单 (4)     │  └────────────────────────────────────┘ │
│               │  ┌────────────────────────────────────┐ │
│  [+ 新分类]   │  │ [POST] /api/recipes                │ │
│               │  │ 创建新菜谱                          │ │
│               │  └────────────────────────────────────┘ │
└───────────────┴─────────────────────────────────────────┘
```

点击Skill卡片打开编辑抽屉/模态框。

### 文件结构
```
app/src/
├── main/
│   ├── services/
│   │   ├── parsers/
│   │   │   ├── index.ts         # 格式检测 + 统一入口
│   │   │   ├── openapi3-parser.ts
│   │   │   ├── swagger2-parser.ts
│   │   │   ├── postman-parser.ts
│   │   │   └── curl-parser.ts
│   │   └── http-client.ts       # HTTP请求（测试用）
│   ├── repositories/
│   │   └── skill-repository.ts  # 数据库操作
│   └── ipc/
│       └── skill-handlers.ts    # Skill相关IPC
├── renderer/
│   ├── components/
│   │   ├── skill/
│   │   │   ├── SkillCard.tsx
│   │   │   ├── SkillList.tsx
│   │   │   ├── SkillEditor.tsx
│   │   │   ├── ImportModal.tsx
│   │   │   ├── CategorySidebar.tsx
│   │   │   └── SkillTestPanel.tsx
│   ├── stores/
│   │   └── useSkillStore.ts
│   └── pages/
│       └── SkillsPage.tsx       # 重写
└── shared/
    └── types/
        └── skill.ts             # Skill类型定义
```

## Risks / Trade-offs
| Risk | Mitigation |
|------|------------|
| 文件可能很大 | 分页导入，限制单次导入数量 |
| 复杂的requestBody schema | 仅解析顶层字段，深层嵌套标记为object |
| Postman变量{{var}}语法 | 保留原样，由用户在Skill中手动配置 |
| cURL命令格式多样 | 支持主流格式，不支持的参数忽略并警告 |

## Open Questions
- 是否需要支持OpenAPI/Swagger的$ref引用解析？（建议Phase 1仅支持简单引用）
- Postman环境变量是否需要导入？（建议Phase 1不导入，保留变量占位符）
