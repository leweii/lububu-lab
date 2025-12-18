// Skill类型定义

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS'

export type ParameterLocation = 'path' | 'query' | 'header' | 'body'

export type ParameterType = 'string' | 'number' | 'boolean' | 'object' | 'array'

export interface SkillParameter {
  name: string
  type: ParameterType
  required: boolean
  description: string
  in: ParameterLocation
  default?: unknown
}

// API examples captured from OpenAPI spec
export interface ApiExamples {
  request?: {
    body?: unknown // Example request body
    parameters?: Record<string, unknown> // Example parameter values
  }
  responses?: Record<string, unknown> // Status code -> example response body
}

// JSON Schema type for structured schema definitions
export interface JsonSchema {
  type?: string
  properties?: Record<string, JsonSchema>
  items?: JsonSchema
  required?: string[]
  enum?: unknown[]
  format?: string
  description?: string
  $ref?: string
  allOf?: JsonSchema[]
  oneOf?: JsonSchema[]
  anyOf?: JsonSchema[]
  additionalProperties?: boolean | JsonSchema
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  pattern?: string
}

// API schemas captured from OpenAPI spec (resolved $ref)
export interface ApiSchemas {
  request?: JsonSchema // Request body schema
  responses?: Record<string, JsonSchema> // Status code -> response schema
}

// Schema names from $ref references (e.g., "BOBulkGetItemsRequest")
export interface ApiSchemaNames {
  request?: string // Request body schema name
  responses?: Record<string, string> // Status code -> response schema name
}

export interface SkillDefinition {
  id: string
  name: string
  description: string
  category: string | null
  api: {
    method: HttpMethod
    endpoint: string
    headers?: Record<string, string>
  }
  parameters: SkillParameter[]
  response: {
    successCodes: number[]
    keyFields: string[]
  }
  createdAt: number
  updatedAt: number
}

// 导入时使用的骨架类型（不含id和时间戳）
export interface SkillSkeleton {
  name: string
  description: string
  category: string | null
  api: {
    method: HttpMethod
    endpoint: string
    headers?: Record<string, string>
  }
  parameters: SkillParameter[]
  response: {
    successCodes: number[]
    keyFields: string[]
  }
  examples?: ApiExamples // Request/response examples from OpenAPI spec
  schemas?: ApiSchemas // Request/response JSON schemas from OpenAPI spec
  schemaNames?: ApiSchemaNames // Schema names from $ref (e.g., "BOBulkGetItemsRequest")
}

// 解析结果
export type ImportFormat = 'openapi3' | 'swagger2' | 'postman' | 'curl' | 'unknown'

export interface ParseResult {
  format: ImportFormat
  skills: SkillSkeleton[]
  errors: string[]
  warnings: string[]
  // Alias for backward compatibility with API terminology
  apis?: SkillSkeleton[]
}

// 分类统计
export interface CategoryStats {
  category: string | null
  count: number
}

// 筛选条件
export interface SkillFilter {
  category?: string | null
  search?: string
}
