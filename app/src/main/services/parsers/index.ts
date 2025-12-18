import yaml from 'js-yaml'
import type { ParseResult, ImportFormat } from '../../../shared/types/api'
import { parseOpenAPI3 } from './openapi3-parser'
import { parseSwagger2 } from './swagger2-parser'
import { parsePostman } from './postman-parser'
import { parseCurl } from './curl-parser'

/**
 * 检测文件格式
 */
export function detectFormat(content: string): ImportFormat {
  const trimmed = content.trim()

  // 检查是否是cURL命令
  if (trimmed.toLowerCase().startsWith('curl ')) {
    return 'curl'
  }

  // 尝试解析为JSON
  let doc: Record<string, unknown>
  try {
    doc = JSON.parse(content)
  } catch {
    // 尝试YAML解析
    try {
      doc = yaml.load(content) as Record<string, unknown>
    } catch {
      return 'unknown'
    }
  }

  // 检测OpenAPI 3.0
  if (typeof doc.openapi === 'string' && doc.openapi.startsWith('3.')) {
    return 'openapi3'
  }

  // 检测Swagger 2.0
  if (doc.swagger === '2.0') {
    return 'swagger2'
  }

  // 检测Postman Collection
  if (
    doc.info &&
    typeof doc.info === 'object' &&
    (doc.info as Record<string, unknown>).schema &&
    typeof (doc.info as Record<string, unknown>).schema === 'string' &&
    ((doc.info as Record<string, unknown>).schema as string).includes('schema.getpostman.com')
  ) {
    return 'postman'
  }

  return 'unknown'
}

/**
 * 解析API定义文件
 */
export function parseApiDefinition(content: string, format?: ImportFormat): ParseResult {
  const detectedFormat = format || detectFormat(content)

  const result: ParseResult = {
    format: detectedFormat,
    apis: [],
    skills: [], // Legacy alias for backward compatibility
    errors: [],
    warnings: [],
  }

  // 如果是YAML，先转换为JSON字符串
  let jsonContent = content
  if (detectedFormat !== 'curl' && detectedFormat !== 'unknown') {
    try {
      const parsed = yaml.load(content)
      jsonContent = JSON.stringify(parsed)
    } catch {
      // 已经是JSON或解析失败，使用原内容
    }
  }

  switch (detectedFormat) {
    case 'openapi3': {
      const parseResult = parseOpenAPI3(jsonContent)
      result.apis = parseResult.skills
      result.skills = parseResult.skills // Legacy alias
      result.errors = parseResult.errors
      break
    }
    case 'swagger2': {
      const parseResult = parseSwagger2(jsonContent)
      result.apis = parseResult.skills
      result.skills = parseResult.skills // Legacy alias
      result.errors = parseResult.errors
      break
    }
    case 'postman': {
      const parseResult = parsePostman(jsonContent)
      result.apis = parseResult.skills
      result.skills = parseResult.skills // Legacy alias
      result.errors = parseResult.errors
      break
    }
    case 'curl': {
      const parseResult = parseCurl(content)
      result.apis = parseResult.skills
      result.skills = parseResult.skills // Legacy alias
      result.errors = parseResult.errors
      result.warnings = parseResult.warnings
      break
    }
    default:
      result.errors.push('无法识别的文件格式，支持的格式：OpenAPI 3.0、Swagger 2.0、Postman Collection、cURL')
  }

  return result
}

/**
 * 获取格式名称
 */
export function getFormatName(format: ImportFormat): string {
  switch (format) {
    case 'openapi3':
      return 'OpenAPI 3.0'
    case 'swagger2':
      return 'Swagger 2.0'
    case 'postman':
      return 'Postman Collection'
    case 'curl':
      return 'cURL'
    default:
      return '未知格式'
  }
}
