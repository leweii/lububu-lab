/**
 * Skill 到 MCP Tool 的转换逻辑
 */

import type { SkillDefinition, SkillParameter } from '../../../shared/types/skill'

export interface MCPToolDefinition {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, JSONSchemaProperty>
    required: string[]
  }
}

interface JSONSchemaProperty {
  type: string
  description?: string
  default?: unknown
  items?: JSONSchemaProperty
}

/**
 * 将 Skill 名称转换为 snake_case 工具名
 */
export function toToolName(skillName: string): string {
  return skillName
    .replace(/[^\w\s\u4e00-\u9fff]/g, '') // 移除特殊字符，保留中文
    .replace(/[\s\u4e00-\u9fff]+/g, '_') // 空格和中文转下划线
    .replace(/([a-z])([A-Z])/g, '$1_$2') // camelCase 转 snake_case
    .toLowerCase()
    .replace(/_+/g, '_') // 合并多个下划线
    .replace(/^_|_$/g, '') // 移除首尾下划线
    || 'unnamed_tool'
}

/**
 * 将 Skill 参数类型转换为 JSON Schema 类型
 */
function toJSONSchemaType(paramType: string): string {
  const typeMap: Record<string, string> = {
    string: 'string',
    number: 'number',
    boolean: 'boolean',
    object: 'object',
    array: 'array',
  }
  return typeMap[paramType] || 'string'
}

/**
 * 将 SkillParameter 转换为 JSON Schema 属性
 */
function toJSONSchemaProperty(param: SkillParameter): JSONSchemaProperty {
  const property: JSONSchemaProperty = {
    type: toJSONSchemaType(param.type),
  }

  if (param.description) {
    property.description = param.description
  }

  if (param.default !== undefined) {
    property.default = param.default
  }

  if (param.type === 'array') {
    property.items = { type: 'string' }
  }

  return property
}

/**
 * 将 Skill 转换为 MCP Tool 定义
 */
export function skillToTool(skill: SkillDefinition): MCPToolDefinition {
  const properties: Record<string, JSONSchemaProperty> = {}
  const required: string[] = []

  // Handle skills with no parameters or undefined parameters
  const params = skill.parameters || []
  for (const param of params) {
    if (param && param.name) {
      properties[param.name] = toJSONSchemaProperty(param)
      if (param.required) {
        required.push(param.name)
      }
    }
  }

  return {
    name: toToolName(skill.name),
    description: `${skill.description || skill.name}\n\nAPI: ${skill.api?.method || 'GET'} ${skill.api?.endpoint || ''}`,
    inputSchema: {
      type: 'object',
      properties,
      required,
    },
  }
}

/**
 * 批量转换 Skills 为 MCP Tools
 */
export function skillsToTools(skills: SkillDefinition[]): MCPToolDefinition[] {
  const tools: MCPToolDefinition[] = []
  const usedNames = new Set<string>()

  for (const skill of skills) {
    let toolName = toToolName(skill.name)

    // 处理重名
    if (usedNames.has(toolName)) {
      let suffix = 2
      while (usedNames.has(`${toolName}_${suffix}`)) {
        suffix++
      }
      toolName = `${toolName}_${suffix}`
    }

    usedNames.add(toolName)

    tools.push({
      ...skillToTool(skill),
      name: toolName,
    })
  }

  return tools
}
