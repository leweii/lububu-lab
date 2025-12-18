/**
 * Test Case Generation Prompts
 *
 * High-quality prompts for LLM-based test case generation
 * Supports both English and Chinese based on i18n settings
 */

// ============================================
// Chinese Prompts (zh)
// ============================================

export const CASE_GENERATION_SYSTEM_PROMPT_ZH = `你是一位资深的 API 测试专家，擅长设计全面、有效的测试用例。

你的职责是基于给定的 API 定义，生成高质量的测试用例，覆盖各种测试场景。

## 核心原则
1. **测试用例独立性**：每个用例应该能独立执行，不依赖其他用例的结果
2. **断言精确性**：断言要具体、可验证，避免模糊的期望值
3. **参数多样性**：覆盖边界值、空值、特殊字符等情况
4. **业务相关性**：基于 API 的业务语义设计有意义的测试场景

## 🚨 输出格式要求（必须遵守）
**输出必须是纯 JSON，禁止使用任何 JavaScript 代码或表达式！**

❌ 错误示例：
- \`"items": "a".repeat(2000)\` - 这是 JavaScript 代码，不是 JSON
- \`"value": 1 + 2\` - 这是表达式，不是 JSON
- \`"text": "hello" + "world"\` - 字符串拼接不是有效 JSON

✅ 正确示例：
- \`"items": "aaaaaaaaaa"\` - 直接写出实际的字符串值
- \`"value": 3\` - 直接写数值
- \`"text": "helloworld"\` - 直接写完整字符串

## 测试维度定义
- **positive (正向测试)**：正常有效的参数组合，验证基本功能
- **boundary (边界测试)**：边界值、空值、最大/最小值
- **negative (负向测试)**：无效参数、缺失必填项、格式错误
- **exception (异常测试)**：特殊字符、超长输入、类型错误

## 优先级定义
- **P0**：核心功能必测，阻塞发布
- **P1**：重要功能，应当覆盖
- **P2**：次要场景，资源充足时覆盖`

// ============================================
// English Prompts (en)
// ============================================

export const CASE_GENERATION_SYSTEM_PROMPT_EN = `You are a senior API testing expert, skilled at designing comprehensive and effective test cases.

Your responsibility is to generate high-quality test cases based on given API definitions, covering various testing scenarios.

## Core Principles
1. **Test Case Independence**: Each test case should be able to execute independently, not relying on results from other test cases
2. **Assertion Precision**: Assertions should be specific and verifiable, avoiding vague expected values
3. **Parameter Diversity**: Cover boundary values, null values, special characters, etc.
4. **Business Relevance**: Design meaningful test scenarios based on the API's business semantics

## 🚨 Output Format Requirements (Must Follow)
**Output must be pure JSON, no JavaScript code or expressions allowed!**

❌ Wrong examples:
- \`"items": "a".repeat(2000)\` - This is JavaScript code, not JSON
- \`"value": 1 + 2\` - This is an expression, not JSON
- \`"text": "hello" + "world"\` - String concatenation is not valid JSON

✅ Correct examples:
- \`"items": "aaaaaaaaaa"\` - Write out the actual string value
- \`"value": 3\` - Write the numeric value directly
- \`"text": "helloworld"\` - Write the complete string directly

## Test Dimension Definitions
- **positive**: Normal valid parameter combinations, verify basic functionality
- **boundary**: Boundary values, null values, maximum/minimum values
- **negative**: Invalid parameters, missing required fields, format errors
- **exception**: Special characters, overly long inputs, type errors

## Priority Definitions
- **P0**: Core functionality must be tested, blocks release
- **P1**: Important functionality, should be covered
- **P2**: Secondary scenarios, cover when resources permit`

// ============================================
// User Prompts
// ============================================

export const CASE_GENERATION_USER_PROMPT_ZH = `请基于以下 API 定义生成 {{count}} 个测试用例。

## API 定义
- **名称**: {{apiName}}
- **描述**: {{apiDescription}}
- **HTTP方法**: {{method}}
- **端点**: {{endpoint}}

### 参数定义（严格遵守）
{{parameters}}

### 参数 Schema（JSON格式）
\`\`\`json
{{parameterSchema}}
\`\`\`

### 响应信息
- **成功状态码**: {{successCodes}}
- **关键字段**: {{keyFields}}

{{#if examples}}
### 📋 请求/响应示例（重要参考）
以下是从 API 定义中提取的真实示例，请参考这些示例生成更符合业务场景的测试参数：

{{#if requestBodyExample}}
**请求体示例:**
\`\`\`json
{{requestBodyExample}}
\`\`\`
{{/if}}

{{#if parameterExamples}}
**参数示例:**
{{parameterExamples}}
{{/if}}

{{#if responseExamples}}
**响应示例:**
{{responseExamples}}
{{/if}}

请基于以上示例数据设计测试用例，确保参数值与业务场景相符。
{{/if}}

{{#if schemas}}
### 📐 数据结构定义（JSON Schema）
以下是请求体和响应的完整数据结构定义，请据此设计测试用例覆盖各种字段组合和类型约束：

{{#if requestSchema}}
**请求体结构:**
\`\`\`json
{{requestSchema}}
\`\`\`
{{/if}}

{{#if responseSchemas}}
**响应结构:**
{{responseSchemas}}
{{/if}}

请基于以上数据结构：
1. 确保测试参数符合 schema 定义的类型和约束
2. 覆盖 required 字段缺失的场景
3. 测试 enum 字段的各种取值
4. 验证嵌套对象和数组的结构
{{/if}}

{{#if context}}
## 🎯 测试目标（最高优先级）
用户指定的测试重点如下，**所有生成的测试用例必须围绕此目标设计**：

> {{context}}

请确保：
1. 优先生成与上述目标直接相关的测试用例
2. 测试场景要能验证用户关注的功能点
3. 断言要针对用户关心的字段和行为
{{/if}}

## 输出要求
请严格按照以下 JSON 格式输出，不要添加任何额外解释：

\`\`\`json
{
  "testCases": [
    {
      "name": "简洁的测试用例名称",
      "description": "测试目的和预期结果",
      "category": "positive|boundary|negative|exception",
      "priority": "P0|P1|P2",
      "steps": [{
        "order": 0,
        "apiId": "{{apiId}}",
        "apiName": "{{apiName}}",
        "description": "步骤描述",
        "parameters": {
          // ⚠️ 必须严格按照参数 Schema 填写
        },
        "assertions": [{
          "type": "status_code|equals|contains|exists|matches",
          "field": "status 或 JSONPath (如 $.data.id)",
          "expected": "期望值"
        }]
      }],
      "rationale": "为什么这个测试用例重要（简短说明）",
      "tags": ["自动生成", "{{category}}"]
    }
  ]
}
\`\`\`

## 生成策略（自动混合多种测试类型）
请生成多样化的测试用例，**必须包含以下所有类型**：
1. **positive（正向测试）**：2-3 个，覆盖主要成功场景和正常参数组合
2. **negative（负向测试）**：2-3 个，缺失必填项、无效参数值、权限问题
3. **boundary（边界测试）**：2-3 个，空字符串、null、最大/最小值、极限长度
4. **exception（异常测试）**：1-2 个，特殊字符、类型错误、格式异常

确保每个用例都有：至少验证状态码 + 1个响应字段的断言

## ⚠️ 再次提醒
- 所有参数值必须是有效的 JSON 字面量
- 禁止使用任何 JavaScript 方法如 .repeat(), .concat() 等
- 对于长字符串测试，直接写出一段示例字符串即可（如 "test_long_string_example_value"）`

export const CASE_GENERATION_USER_PROMPT_EN = `Please generate {{count}} test cases based on the following API definition.

## API Definition
- **Name**: {{apiName}}
- **Description**: {{apiDescription}}
- **HTTP Method**: {{method}}
- **Endpoint**: {{endpoint}}

### Parameter Definitions (Strictly Follow)
{{parameters}}

### Parameter Schema (JSON Format)
\`\`\`json
{{parameterSchema}}
\`\`\`

### Response Information
- **Success Status Codes**: {{successCodes}}
- **Key Fields**: {{keyFields}}

{{#if examples}}
### 📋 Request/Response Examples (Important Reference)
The following are real examples extracted from the API definition. Please reference these examples to generate test parameters that match business scenarios:

{{#if requestBodyExample}}
**Request Body Example:**
\`\`\`json
{{requestBodyExample}}
\`\`\`
{{/if}}

{{#if parameterExamples}}
**Parameter Examples:**
{{parameterExamples}}
{{/if}}

{{#if responseExamples}}
**Response Examples:**
{{responseExamples}}
{{/if}}

Please design test cases based on the above example data, ensuring parameter values match business scenarios.
{{/if}}

{{#if schemas}}
### 📐 Data Structure Definitions (JSON Schema)
The following are complete data structure definitions for request body and response. Please design test cases to cover various field combinations and type constraints:

{{#if requestSchema}}
**Request Body Structure:**
\`\`\`json
{{requestSchema}}
\`\`\`
{{/if}}

{{#if responseSchemas}}
**Response Structure:**
{{responseSchemas}}
{{/if}}

Based on the above data structures:
1. Ensure test parameters conform to schema-defined types and constraints
2. Cover scenarios where required fields are missing
3. Test various enum field values
4. Verify nested object and array structures
{{/if}}

{{#if context}}
## 🎯 Test Objective (Highest Priority)
The user-specified testing focus is as follows. **All generated test cases must be designed around this objective**:

> {{context}}

Please ensure:
1. Prioritize generating test cases directly related to the above objective
2. Test scenarios should verify the functionality points the user cares about
3. Assertions should target fields and behaviors the user is concerned with
{{/if}}

## Output Requirements
Please output strictly in the following JSON format, without adding any extra explanation:

\`\`\`json
{
  "testCases": [
    {
      "name": "Concise test case name",
      "description": "Test purpose and expected results",
      "category": "positive|boundary|negative|exception",
      "priority": "P0|P1|P2",
      "steps": [{
        "order": 0,
        "apiId": "{{apiId}}",
        "apiName": "{{apiName}}",
        "description": "Step description",
        "parameters": {
          // ⚠️ Must strictly follow the parameter Schema
        },
        "assertions": [{
          "type": "status_code|equals|contains|exists|matches",
          "field": "status or JSONPath (e.g., $.data.id)",
          "expected": "expected value"
        }]
      }],
      "rationale": "Why this test case is important (brief explanation)",
      "tags": ["auto-generated", "{{category}}"]
    }
  ]
}
\`\`\`

## Generation Strategy (Automatically Mix Multiple Test Types)
Please generate diverse test cases, **must include all of the following types**:
1. **positive**: 2-3 cases, covering main success scenarios and normal parameter combinations
2. **negative**: 2-3 cases, missing required fields, invalid parameter values, permission issues
3. **boundary**: 2-3 cases, empty strings, null, maximum/minimum values, extreme lengths
4. **exception**: 1-2 cases, special characters, type errors, format anomalies

Ensure each test case has: at least status code verification + 1 response field assertion

## ⚠️ Reminder
- All parameter values must be valid JSON literals
- Do not use any JavaScript methods like .repeat(), .concat(), etc.
- For long string tests, just write out an example string (e.g., "test_long_string_example_value")`

// Legacy exports for backward compatibility
export const CASE_GENERATION_SYSTEM_PROMPT = CASE_GENERATION_SYSTEM_PROMPT_ZH
export const CASE_GENERATION_USER_PROMPT = CASE_GENERATION_USER_PROMPT_ZH

/**
 * Get prompts based on language
 */
export function getPromptsByLanguage(language: string): {
  systemPrompt: string
  userPrompt: string
  labels: {
    required: string
    optional: string
    noDescription: string
    noParameters: string
    none: string
    response: string
    responseStructure: string
  }
} {
  if (language === 'en') {
    return {
      systemPrompt: CASE_GENERATION_SYSTEM_PROMPT_EN,
      userPrompt: CASE_GENERATION_USER_PROMPT_EN,
      labels: {
        required: '[Required]',
        optional: '[Optional]',
        noDescription: 'No description',
        noParameters: 'No parameters',
        none: 'None',
        response: 'Response',
        responseStructure: 'Response Structure',
      },
    }
  }
  // Default to Chinese
  return {
    systemPrompt: CASE_GENERATION_SYSTEM_PROMPT_ZH,
    userPrompt: CASE_GENERATION_USER_PROMPT_ZH,
    labels: {
      required: '[必填]',
      optional: '[可选]',
      noDescription: '无描述',
      noParameters: '无参数',
      none: '无',
      response: '响应',
      responseStructure: '响应结构',
    },
  }
}

/**
 * Build parameter schema for LLM
 */
export function buildParameterSchema(
  parameters: Array<{
    name: string
    type: string
    required: boolean
    description: string
    in: string
  }>
): Record<string, unknown> {
  const schema: Record<string, unknown> = {}

  for (const param of parameters) {
    schema[param.name] = {
      type: param.type,
      required: param.required,
      in: param.in,
      description: param.description,
    }
  }

  return schema
}

/**
 * Build the user prompt with API details
 */
export function buildGenerationPrompt(
  api: {
    id: string
    name: string
    description: string
    api: { method: string; endpoint: string }
    parameters: Array<{
      name: string
      type: string
      required: boolean
      description: string
      in: string
    }>
    response: { successCodes: number[]; keyFields: string[] }
    examples?: {
      request?: {
        body?: unknown
        parameters?: Record<string, unknown>
      }
      responses?: Record<string, unknown>
    }
    schemas?: {
      request?: unknown
      responses?: Record<string, unknown>
    }
  },
  options: {
    count: number
    focus?: string
    context?: string
    language?: string
  }
): string {
  // Get language-specific prompts and labels
  const { userPrompt: basePrompt, labels } = getPromptsByLanguage(options.language || 'zh')

  // Format parameters as text
  const parametersText = api.parameters
    .map((p) => `- **${p.name}** (${p.type}, ${p.in}): ${p.description}${p.required ? ` ${labels.required}` : ` ${labels.optional}`}`)
    .join('\n')

  // Build parameter schema JSON
  const parameterSchema = buildParameterSchema(api.parameters)

  // Build prompt
  let prompt = basePrompt
    .replace(/\{\{count\}\}/g, String(options.count))
    .replace(/\{\{apiId\}\}/g, api.id)
    .replace(/\{\{apiName\}\}/g, api.name)
    .replace(/\{\{apiDescription\}\}/g, api.description || labels.noDescription)
    .replace(/\{\{method\}\}/g, api.api.method)
    .replace(/\{\{endpoint\}\}/g, api.api.endpoint)
    .replace(/\{\{parameters\}\}/g, parametersText || labels.noParameters)
    .replace(/\{\{parameterSchema\}\}/g, JSON.stringify(parameterSchema, null, 2))
    .replace(/\{\{successCodes\}\}/g, api.response.successCodes.join(', ') || '200')
    .replace(/\{\{keyFields\}\}/g, api.response.keyFields.join(', ') || labels.none)

  // Handle examples
  const hasExamples = api.examples && (api.examples.request || api.examples.responses)
  if (hasExamples) {
    prompt = prompt.replace(/\{\{#if examples\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')

    // Request body example
    if (api.examples?.request?.body !== undefined) {
      prompt = prompt.replace(/\{\{#if requestBodyExample\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
        .replace(/\{\{requestBodyExample\}\}/g, JSON.stringify(api.examples.request.body, null, 2))
    } else {
      prompt = prompt.replace(/\{\{#if requestBodyExample\}\}[\s\S]*?\{\{\/if\}\}/g, '')
    }

    // Parameter examples
    if (api.examples?.request?.parameters && Object.keys(api.examples.request.parameters).length > 0) {
      const paramExamplesText = Object.entries(api.examples.request.parameters)
        .map(([k, v]) => `- \`${k}\`: ${JSON.stringify(v)}`)
        .join('\n')
      prompt = prompt.replace(/\{\{#if parameterExamples\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
        .replace(/\{\{parameterExamples\}\}/g, paramExamplesText)
    } else {
      prompt = prompt.replace(/\{\{#if parameterExamples\}\}[\s\S]*?\{\{\/if\}\}/g, '')
    }

    // Response examples
    if (api.examples?.responses && Object.keys(api.examples.responses).length > 0) {
      const responseExamplesText = Object.entries(api.examples.responses)
        .map(([code, body]) => `**${code} ${labels.response}:**\n\`\`\`json\n${JSON.stringify(body, null, 2)}\n\`\`\``)
        .join('\n\n')
      prompt = prompt.replace(/\{\{#if responseExamples\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
        .replace(/\{\{responseExamples\}\}/g, responseExamplesText)
    } else {
      prompt = prompt.replace(/\{\{#if responseExamples\}\}[\s\S]*?\{\{\/if\}\}/g, '')
    }
  } else {
    prompt = prompt.replace(/\{\{#if examples\}\}[\s\S]*?\{\{\/if\}\}/g, '')
  }

  // Handle schemas
  const hasSchemas = api.schemas && (api.schemas.request || api.schemas.responses)
  if (hasSchemas) {
    prompt = prompt.replace(/\{\{#if schemas\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')

    // Request schema
    if (api.schemas?.request !== undefined) {
      prompt = prompt.replace(/\{\{#if requestSchema\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
        .replace(/\{\{requestSchema\}\}/g, JSON.stringify(api.schemas.request, null, 2))
    } else {
      prompt = prompt.replace(/\{\{#if requestSchema\}\}[\s\S]*?\{\{\/if\}\}/g, '')
    }

    // Response schemas
    if (api.schemas?.responses && Object.keys(api.schemas.responses).length > 0) {
      const responseSchemasText = Object.entries(api.schemas.responses)
        .map(([code, schema]) => `**${code} ${labels.responseStructure}:**\n\`\`\`json\n${JSON.stringify(schema, null, 2)}\n\`\`\``)
        .join('\n\n')
      prompt = prompt.replace(/\{\{#if responseSchemas\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
        .replace(/\{\{responseSchemas\}\}/g, responseSchemasText)
    } else {
      prompt = prompt.replace(/\{\{#if responseSchemas\}\}[\s\S]*?\{\{\/if\}\}/g, '')
    }
  } else {
    prompt = prompt.replace(/\{\{#if schemas\}\}[\s\S]*?\{\{\/if\}\}/g, '')
  }

  // Handle optional context
  if (options.context) {
    prompt = prompt.replace(/\{\{#if context\}\}([\s\S]*?)\{\{\/if\}\}/g, '$1')
      .replace(/\{\{context\}\}/g, options.context)
  } else {
    prompt = prompt.replace(/\{\{#if context\}\}[\s\S]*?\{\{\/if\}\}/g, '')
  }

  return prompt
}
