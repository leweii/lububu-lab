import type { SkillSkeleton, SkillParameter, HttpMethod, ParameterType } from '../../../shared/types/skill'

interface Swagger2Doc {
  swagger: string
  info?: { title?: string }
  basePath?: string
  paths?: Record<string, Record<string, Swagger2Operation>>
  definitions?: Record<string, Swagger2Schema>
}

interface Swagger2Operation {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  parameters?: Swagger2Parameter[]
  responses?: Record<string, { description?: string }>
}

interface Swagger2Parameter {
  name: string
  in: 'path' | 'query' | 'header' | 'body' | 'formData'
  required?: boolean
  description?: string
  type?: string
  schema?: Swagger2Schema
}

interface Swagger2Schema {
  type?: string
  properties?: Record<string, Swagger2Schema>
  required?: string[]
  items?: Swagger2Schema
  $ref?: string
}

function mapType(type?: string): ParameterType {
  switch (type) {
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
  schema: Swagger2Schema | undefined,
  requiredFields: string[] = []
): SkillParameter[] {
  if (!schema || !schema.properties) return []

  return Object.entries(schema.properties).map(([name, prop]) => ({
    name,
    type: mapType(prop.type),
    required: requiredFields.includes(name),
    description: '',
    in: 'body' as const,
  }))
}

export function parseSwagger2(content: string): { skills: SkillSkeleton[]; errors: string[] } {
  const skills: SkillSkeleton[] = []
  const errors: string[] = []

  let doc: Swagger2Doc
  try {
    doc = JSON.parse(content)
  } catch {
    errors.push('无法解析JSON内容')
    return { skills, errors }
  }

  if (doc.swagger !== '2.0') {
    errors.push(`不支持的Swagger版本: ${doc.swagger}`)
    return { skills, errors }
  }

  if (!doc.paths) {
    errors.push('文件中没有paths定义')
    return { skills, errors }
  }

  const basePath = doc.basePath || ''

  for (const [path, methods] of Object.entries(doc.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      if (['get', 'post', 'put', 'delete', 'patch', 'head', 'options'].includes(method.toLowerCase())) {
        const parameters: SkillParameter[] = []

        if (operation.parameters) {
          for (const param of operation.parameters) {
            if (param.in === 'body' && param.schema) {
              // 解析body schema
              const bodyParams = extractParametersFromSchema(param.schema, param.schema.required)
              parameters.push(...bodyParams)
            } else if (param.in !== 'body') {
              parameters.push({
                name: param.name,
                type: mapType(param.type),
                required: param.required || param.in === 'path',
                description: param.description || '',
                in: param.in === 'formData' ? 'body' : param.in,
              })
            }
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
        const endpoint = basePath ? `${basePath}${path}` : path

        skills.push({
          name,
          description,
          category,
          api: {
            method: method.toUpperCase() as HttpMethod,
            endpoint,
          },
          parameters,
          response: {
            successCodes: successCodes.length > 0 ? successCodes : [200],
            keyFields: [],
          },
        })
      }
    }
  }

  return { skills, errors }
}
