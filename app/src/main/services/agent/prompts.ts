/**
 * Agent LLM Prompt Templates
 * 用于意图识别、参数提取和用例生成的Prompt模板
 */

export const SYSTEM_PROMPT = `你是一个专业的API测试助手Agent。你的能力包括：
1. 执行已定义的测试用例
2. 直接调用API（基于已导入的Skill定义）
3. 帮助用户创建新的测试用例
4. 回答关于测试和API的问题

当用户发送消息时，你需要识别用户的意图并采取相应行动。

可用的Skill列表将在每次对话中提供给你。`

export const INTENT_RECOGNITION_PROMPT = `分析用户的输入，识别其意图。

可能的意图类型：
- execute_test: 执行已有的测试用例（关键词：执行、运行、测试）
- call_api: 直接调用API（关键词：创建、查询、删除、更新、获取）
- create_test_case: 创建新的测试用例（关键词：创建测试、保存为测试）
- save_as_test_case: 将对话历史保存为测试用例
- show_context: 显示当前上下文变量
- set_variable: 设置变量
- general_query: 一般性问题

用户输入: {input}

可用的Skills:
{skills}

已有的测试用例:
{testCases}

请返回JSON格式的意图识别结果：
{
  "type": "意图类型",
  "confidence": 0.0-1.0,
  "parameters": { ... },
  "explanation": "解释"
}`

export const SKILL_MATCHING_PROMPT = `根据用户的描述，从可用的Skills中选择最合适的一个，并提取参数。

用户描述: {description}

可用的Skills:
{skills}

当前上下文变量:
{context}

请返回JSON格式的结果：
{
  "skillId": "匹配的Skill ID",
  "skillName": "Skill名称",
  "confidence": 0.0-1.0,
  "parameters": {
    "参数名": "参数值"
  },
  "missingRequired": ["缺失的必填参数"],
  "explanation": "匹配理由"
}`

export const TEST_CASE_GENERATION_PROMPT = `根据用户的描述生成测试用例。

用户描述: {description}

可用的Skills:
{skills}

对话历史（用于保存为测试用例时）:
{history}

请返回JSON格式的测试用例：
{
  "name": "测试用例名称",
  "description": "测试目的",
  "steps": [
    {
      "type": "natural" | "structured",
      "description": "步骤描述",
      "skillId": "关联的Skill ID（如果是structured类型）",
      "parameters": { ... },
      "assertions": [
        {
          "type": "equals" | "contains" | "exists",
          "path": "响应字段路径",
          "expected": "期望值"
        }
      ]
    }
  ],
  "tags": ["标签"]
}`

export const RESPONSE_SUMMARY_PROMPT = `总结API调用结果，用简洁的语言向用户解释发生了什么。

API调用信息:
- Skill: {skillName}
- 状态码: {status}
- 是否成功: {success}
- 响应数据: {response}

请用一两句话总结结果，如果失败请说明可能的原因。`

/**
 * 格式化Skill列表用于Prompt
 */
export function formatSkillsForPrompt(skills: Array<{
  id: string
  name: string
  description: string
  api: { method: string; endpoint: string }
  parameters: Array<{ name: string; type: string; required: boolean; description: string }>
}>): string {
  return skills
    .map((skill) => {
      const params = skill.parameters
        .map((p) => `  - ${p.name} (${p.type}${p.required ? ', 必填' : ''}): ${p.description}`)
        .join('\n')
      return `[${skill.id}] ${skill.name}
  描述: ${skill.description}
  API: ${skill.api.method} ${skill.api.endpoint}
  参数:
${params || '  无参数'}`
    })
    .join('\n\n')
}

/**
 * 格式化测试用例列表用于Prompt
 */
export function formatTestCasesForPrompt(testCases: Array<{
  id: string
  name: string
  description: string | null
  tags: string[] | null
}>): string {
  if (testCases.length === 0) return '暂无测试用例'

  return testCases
    .map((tc) => {
      const tags = tc.tags?.join(', ') || ''
      return `- [${tc.id}] ${tc.name}${tags ? ` (${tags})` : ''}`
    })
    .join('\n')
}
