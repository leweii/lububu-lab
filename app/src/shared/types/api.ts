// API Definition Types

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS'

export type ParameterLocation = 'path' | 'query' | 'header' | 'body'

export type ParameterType = 'string' | 'number' | 'boolean' | 'object' | 'array'

export interface ApiParameter {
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

export interface ApiDefinition {
  id: string
  name: string
  description: string
  category: string | null
  api: {
    method: HttpMethod
    endpoint: string
    headers?: Record<string, string>
  }
  parameters: ApiParameter[]
  response: {
    successCodes: number[]
    keyFields: string[]
  }
  examples?: ApiExamples // Request/response examples from OpenAPI spec
  schemas?: ApiSchemas // Request/response JSON schemas from OpenAPI spec
  schemaNames?: ApiSchemaNames // Schema names from $ref (e.g., "BOBulkGetItemsRequest")
  createdAt: number
  updatedAt: number
}

// Skeleton type for import (without id and timestamps)
export interface ApiSkeleton {
  name: string
  description: string
  category: string | null
  api: {
    method: HttpMethod
    endpoint: string
    headers?: Record<string, string>
  }
  parameters: ApiParameter[]
  response: {
    successCodes: number[]
    keyFields: string[]
  }
  examples?: ApiExamples // Request/response examples from OpenAPI spec
  schemas?: ApiSchemas // Request/response JSON schemas from OpenAPI spec
  schemaNames?: ApiSchemaNames // Schema names from $ref (e.g., "BOBulkGetItemsRequest")
}

// Parse result
export type ImportFormat = 'openapi3' | 'swagger2' | 'postman' | 'curl' | 'unknown'

export interface ParseResult {
  format: ImportFormat
  apis: ApiSkeleton[]
  errors: string[]
  warnings: string[]
  // Legacy alias for backward compatibility (always mirrors apis)
  skills: ApiSkeleton[]
}

// Category statistics
export interface CategoryStats {
  category: string | null
  count: number
}

// Filter options
export interface ApiFilter {
  category?: string | null
  search?: string
}

// Legacy aliases for backward compatibility during migration
export type SkillParameter = ApiParameter
export type SkillDefinition = ApiDefinition
export type SkillSkeleton = ApiSkeleton
export type SkillFilter = ApiFilter
