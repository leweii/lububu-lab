import type { SkillSkeleton, SkillParameter, HttpMethod, ParameterType, ApiExamples, ApiSchemas, JsonSchema, ApiSchemaNames } from '../../../shared/types/skill'

interface OpenAPI3Doc {
  openapi: string
  info?: { title?: string }
  paths?: Record<string, Record<string, OpenAPI3Operation>>
  components?: {
    schemas?: Record<string, OpenAPI3Schema>
  }
}

interface OpenAPI3MediaType {
  schema?: OpenAPI3Schema
  example?: unknown
  examples?: Record<string, { value?: unknown; summary?: string }>
}

interface OpenAPI3Operation {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  parameters?: OpenAPI3Parameter[]
  requestBody?: {
    content?: Record<string, OpenAPI3MediaType>
  }
  responses?: Record<string, OpenAPI3Response>
}

interface OpenAPI3Response {
  description?: string
  content?: Record<string, OpenAPI3MediaType>
}

interface OpenAPI3Parameter {
  name: string
  in: 'path' | 'query' | 'header' | 'cookie'
  required?: boolean
  description?: string
  schema?: OpenAPI3Schema
  example?: unknown
}

interface OpenAPI3Schema {
  type?: string
  properties?: Record<string, OpenAPI3Schema>
  required?: string[]
  items?: OpenAPI3Schema
  $ref?: string
  example?: unknown
  enum?: unknown[]
  format?: string
  description?: string
  allOf?: OpenAPI3Schema[]
  oneOf?: OpenAPI3Schema[]
  anyOf?: OpenAPI3Schema[]
  additionalProperties?: boolean | OpenAPI3Schema
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  pattern?: string
}

function mapType(schema?: OpenAPI3Schema): ParameterType {
  if (!schema) return 'string'
  switch (schema.type) {
    case 'integer':
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'array':
      return 'array'
    case 'object':
      return 'object'
    default:
      return 'string'
  }
}

function extractParametersFromSchema(
  schema: OpenAPI3Schema | undefined,
  requiredFields: string[] = []
): SkillParameter[] {
  if (!schema || !schema.properties) return []

  return Object.entries(schema.properties).map(([name, prop]) => ({
    name,
    type: mapType(prop),
    required: requiredFields.includes(name),
    description: '',
    in: 'body' as const,
  }))
}

/**
 * Resolve $ref references in OpenAPI schema
 * @param schema The schema that may contain $ref
 * @param components The components object containing schema definitions
 * @param visited Set to track circular references
 * @returns Resolved JsonSchema
 */
function resolveSchemaRef(
  schema: OpenAPI3Schema | undefined,
  components: Record<string, OpenAPI3Schema> | undefined,
  visited: Set<string> = new Set()
): JsonSchema | undefined {
  if (!schema) return undefined

  // Handle $ref
  if (schema.$ref) {
    // Extract schema name from $ref (e.g., "#/components/schemas/MySchema" -> "MySchema")
    const refMatch = schema.$ref.match(/#\/components\/schemas\/(.+)/)
    if (refMatch && components) {
      const schemaName = refMatch[1]

      // Prevent circular references
      if (visited.has(schemaName)) {
        return { type: 'object', description: `(circular ref: ${schemaName})` }
      }

      const referencedSchema = components[schemaName]
      if (referencedSchema) {
        visited.add(schemaName)
        const resolved = resolveSchemaRef(referencedSchema, components, visited)
        visited.delete(schemaName)
        return resolved
      }
    }
    // Return reference as-is if cannot resolve
    return { $ref: schema.$ref }
  }

  // Build resolved schema
  const result: JsonSchema = {}

  if (schema.type) result.type = schema.type
  if (schema.description) result.description = schema.description
  if (schema.format) result.format = schema.format
  if (schema.enum) result.enum = schema.enum
  if (schema.required) result.required = schema.required
  if (schema.minLength !== undefined) result.minLength = schema.minLength
  if (schema.maxLength !== undefined) result.maxLength = schema.maxLength
  if (schema.minimum !== undefined) result.minimum = schema.minimum
  if (schema.maximum !== undefined) result.maximum = schema.maximum
  if (schema.pattern) result.pattern = schema.pattern

  // Resolve nested properties
  if (schema.properties) {
    result.properties = {}
    for (const [key, prop] of Object.entries(schema.properties)) {
      const resolvedProp = resolveSchemaRef(prop, components, visited)
      if (resolvedProp) {
        result.properties[key] = resolvedProp
      }
    }
  }

  // Resolve items (for arrays)
  if (schema.items) {
    result.items = resolveSchemaRef(schema.items, components, visited)
  }

  // Resolve additionalProperties
  if (schema.additionalProperties !== undefined) {
    if (typeof schema.additionalProperties === 'boolean') {
      result.additionalProperties = schema.additionalProperties
    } else {
      result.additionalProperties = resolveSchemaRef(schema.additionalProperties, components, visited)
    }
  }

  // Resolve allOf/oneOf/anyOf
  if (schema.allOf) {
    result.allOf = schema.allOf
      .map(s => resolveSchemaRef(s, components, visited))
      .filter((s): s is JsonSchema => s !== undefined)
  }
  if (schema.oneOf) {
    result.oneOf = schema.oneOf
      .map(s => resolveSchemaRef(s, components, visited))
      .filter((s): s is JsonSchema => s !== undefined)
  }
  if (schema.anyOf) {
    result.anyOf = schema.anyOf
      .map(s => resolveSchemaRef(s, components, visited))
      .filter((s): s is JsonSchema => s !== undefined)
  }

  return result
}

/**
 * Extract schema name from $ref path
 * e.g., "#/components/schemas/BOBulkGetItemsRequest" -> "BOBulkGetItemsRequest"
 */
function extractSchemaNameFromRef(schema: OpenAPI3Schema | undefined): string | undefined {
  if (!schema?.$ref) return undefined
  const refMatch = schema.$ref.match(/#\/components\/schemas\/(.+)/)
  return refMatch ? refMatch[1] : undefined
}

/**
 * Extract schema names from an operation's request body and responses
 */
function extractSchemaNames(operation: OpenAPI3Operation): ApiSchemaNames | undefined {
  const schemaNames: ApiSchemaNames = {}

  // Extract request body schema name
  if (operation.requestBody?.content) {
    const jsonContent = operation.requestBody.content['application/json']
    const requestName = extractSchemaNameFromRef(jsonContent?.schema)
    if (requestName) {
      schemaNames.request = requestName
    }
  }

  // Extract response schema names
  if (operation.responses) {
    const responseNames: Record<string, string> = {}
    for (const [code, response] of Object.entries(operation.responses)) {
      if (response.content) {
        const jsonContent = response.content['application/json']
        const responseName = extractSchemaNameFromRef(jsonContent?.schema)
        if (responseName) {
          responseNames[code] = responseName
        }
      }
    }
    if (Object.keys(responseNames).length > 0) {
      schemaNames.responses = responseNames
    }
  }

  // Return undefined if no schema names found
  if (!schemaNames.request && !schemaNames.responses) {
    return undefined
  }

  return schemaNames
}

/**
 * Extract schemas from an operation's request body and responses
 */
function extractSchemas(
  operation: OpenAPI3Operation,
  components: Record<string, OpenAPI3Schema> | undefined
): ApiSchemas | undefined {
  const schemas: ApiSchemas = {}

  // Extract request body schema
  if (operation.requestBody?.content) {
    const jsonContent = operation.requestBody.content['application/json']
    if (jsonContent?.schema) {
      const resolvedSchema = resolveSchemaRef(jsonContent.schema, components)
      if (resolvedSchema) {
        schemas.request = resolvedSchema
      }
    }
  }

  // Extract response schemas
  if (operation.responses) {
    const responseSchemas: Record<string, JsonSchema> = {}
    for (const [code, response] of Object.entries(operation.responses)) {
      if (response.content) {
        const jsonContent = response.content['application/json']
        if (jsonContent?.schema) {
          const resolvedSchema = resolveSchemaRef(jsonContent.schema, components)
          if (resolvedSchema) {
            responseSchemas[code] = resolvedSchema
          }
        }
      }
    }
    if (Object.keys(responseSchemas).length > 0) {
      schemas.responses = responseSchemas
    }
  }

  // Return undefined if no schemas found
  if (!schemas.request && !schemas.responses) {
    return undefined
  }

  return schemas
}

/**
 * Extract examples from OpenAPI media type (handles both `example` and `examples` fields)
 */
function extractMediaTypeExample(mediaType: OpenAPI3MediaType | undefined): unknown | undefined {
  if (!mediaType) return undefined

  // Prefer direct example
  if (mediaType.example !== undefined) {
    return mediaType.example
  }

  // Fall back to first example from examples object
  if (mediaType.examples) {
    const firstKey = Object.keys(mediaType.examples)[0]
    if (firstKey && mediaType.examples[firstKey]?.value !== undefined) {
      return mediaType.examples[firstKey].value
    }
  }

  // Check schema example
  if (mediaType.schema?.example !== undefined) {
    return mediaType.schema.example
  }

  return undefined
}

/**
 * Extract examples from an operation's request body, parameters, and responses
 */
function extractExamples(
  operation: OpenAPI3Operation
): ApiExamples | undefined {
  const examples: ApiExamples = {}

  // Extract request body example
  if (operation.requestBody?.content) {
    const jsonContent = operation.requestBody.content['application/json']
    const bodyExample = extractMediaTypeExample(jsonContent)
    if (bodyExample !== undefined) {
      examples.request = { body: bodyExample }
    }
  }

  // Extract parameter examples
  if (operation.parameters) {
    const paramExamples: Record<string, unknown> = {}
    for (const param of operation.parameters) {
      if (param.example !== undefined) {
        paramExamples[param.name] = param.example
      } else if (param.schema?.example !== undefined) {
        paramExamples[param.name] = param.schema.example
      }
    }
    if (Object.keys(paramExamples).length > 0) {
      examples.request = { ...examples.request, parameters: paramExamples }
    }
  }

  // Extract response examples
  if (operation.responses) {
    const responseExamples: Record<string, unknown> = {}
    for (const [code, response] of Object.entries(operation.responses)) {
      if (response.content) {
        const jsonContent = response.content['application/json']
        const respExample = extractMediaTypeExample(jsonContent)
        if (respExample !== undefined) {
          responseExamples[code] = respExample
        }
      }
    }
    if (Object.keys(responseExamples).length > 0) {
      examples.responses = responseExamples
    }
  }

  // Return undefined if no examples found
  if (!examples.request && !examples.responses) {
    return undefined
  }

  return examples
}

export function parseOpenAPI3(content: string): { skills: SkillSkeleton[]; errors: string[] } {
  const skills: SkillSkeleton[] = []
  const errors: string[] = []

  let doc: OpenAPI3Doc
  try {
    doc = JSON.parse(content)
  } catch {
    // 可能是YAML，调用者应该先转换
    errors.push('无法解析JSON内容')
    return { skills, errors }
  }

  if (!doc.openapi?.startsWith('3.0')) {
    errors.push(`不支持的OpenAPI版本: ${doc.openapi}`)
    return { skills, errors }
  }

  if (!doc.paths) {
    errors.push('文件中没有paths定义')
    return { skills, errors }
  }

  for (const [path, methods] of Object.entries(doc.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (['get', 'post', 'put', 'delete', 'patch', 'head', 'options'].includes(method.toLowerCase())) {
        const parameters: SkillParameter[] = []

        // 解析路径/查询/头部参数
        if (operation.parameters) {
          for (const param of operation.parameters) {
            parameters.push({
              name: param.name,
              type: mapType(param.schema),
              required: param.required || param.in === 'path',
              description: param.description || '',
              in: param.in === 'cookie' ? 'header' : param.in,
            })
          }
        }

        // 解析请求体
        if (operation.requestBody?.content) {
          const jsonContent = operation.requestBody.content['application/json']
          if (jsonContent?.schema) {
            const bodyParams = extractParametersFromSchema(
              jsonContent.schema,
              jsonContent.schema.required
            )
            parameters.push(...bodyParams)
          }
        }

        // 提取成功状态码
        const successCodes: number[] = []
        if (operation.responses) {
          for (const code of Object.keys(operation.responses)) {
            const codeNum = parseInt(code, 10)
            if (codeNum >= 200 && codeNum < 300) {
              successCodes.push(codeNum)
            }
          }
        }

        const name = operation.operationId || `${method.toUpperCase()} ${path}`
        const description = operation.summary || operation.description || ''
        const category = operation.tags?.[0] || null

        // Extract request/response examples
        const examples = extractExamples(operation)

        // Extract request/response schemas (with $ref resolution)
        const schemas = extractSchemas(operation, doc.components?.schemas)

        // Extract schema names from $ref (e.g., "BOBulkGetItemsRequest")
        const schemaNames = extractSchemaNames(operation)

        skills.push({
          name,
          description,
          category,
          api: {
            method: method.toUpperCase() as HttpMethod,
            endpoint: path,
          },
          parameters,
          response: {
            successCodes: successCodes.length > 0 ? successCodes : [200],
            keyFields: [],
          },
          examples,
          schemas,
          schemaNames,
        })
      }
    }
  }

  return { skills, errors }
}
