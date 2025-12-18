/**
 * Skill Matcher - 根据用户输入匹配最合适的Skill
 */

import type { SkillDefinition } from '../../../shared/types/skill'

interface SkillMatch {
  skill: SkillDefinition
  confidence: number
  matchedParams: Record<string, unknown>
  missingRequired: string[]
}

// 动作关键词到HTTP方法的映射
const ACTION_TO_METHOD: Record<string, string[]> = {
  create: ['POST'],
  add: ['POST'],
  new: ['POST'],
  创建: ['POST'],
  新建: ['POST'],
  添加: ['POST'],

  get: ['GET'],
  query: ['GET'],
  fetch: ['GET'],
  list: ['GET'],
  查询: ['GET'],
  获取: ['GET'],
  查看: ['GET'],
  列表: ['GET'],

  update: ['PUT', 'PATCH'],
  modify: ['PUT', 'PATCH'],
  更新: ['PUT', 'PATCH'],
  修改: ['PUT', 'PATCH'],

  delete: ['DELETE'],
  remove: ['DELETE'],
  删除: ['DELETE'],
  移除: ['DELETE'],
}

// 常见实体名称映射
const ENTITY_KEYWORDS: Record<string, string[]> = {
  recipe: ['菜谱', '食谱', '菜品', 'recipe'],
  menu: ['菜单', 'menu'],
  ingredient: ['食材', '原料', '配料', 'ingredient'],
  category: ['分类', '类别', 'category'],
  user: ['用户', 'user'],
  order: ['订单', 'order'],
}

/**
 * 计算两个字符串的相似度 (0-1)
 */
function stringSimilarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2
  const shorter = s1.length > s2.length ? s2 : s1

  if (longer.length === 0) return 1.0

  // 简单的包含检查
  if (longer.toLowerCase().includes(shorter.toLowerCase())) {
    return shorter.length / longer.length
  }

  return 0
}

/**
 * 从用户输入中检测动作类型
 */
function detectAction(input: string): string[] {
  const lowerInput = input.toLowerCase()
  const matchedMethods: string[] = []

  for (const [action, methods] of Object.entries(ACTION_TO_METHOD)) {
    if (lowerInput.includes(action)) {
      matchedMethods.push(...methods)
    }
  }

  return [...new Set(matchedMethods)]
}

/**
 * 从用户输入中检测实体类型
 */
function detectEntity(input: string): string[] {
  const lowerInput = input.toLowerCase()
  const matchedEntities: string[] = []

  for (const [entity, keywords] of Object.entries(ENTITY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerInput.includes(keyword.toLowerCase())) {
        matchedEntities.push(entity)
        break
      }
    }
  }

  return matchedEntities
}

/**
 * 匹配最合适的Skill
 */
export function matchSkill(
  input: string,
  skills: SkillDefinition[],
  extractedParams: Record<string, unknown> = {}
): SkillMatch | null {
  if (skills.length === 0) return null

  const detectedMethods = detectAction(input)
  const detectedEntities = detectEntity(input)

  const candidates: Array<{
    skill: SkillDefinition
    score: number
  }> = []

  for (const skill of skills) {
    let score = 0

    // 方法匹配
    if (detectedMethods.length > 0) {
      if (detectedMethods.includes(skill.api.method)) {
        score += 0.3
      }
    }

    // 实体名称匹配 (检查endpoint和name)
    if (detectedEntities.length > 0) {
      for (const entity of detectedEntities) {
        if (
          skill.api.endpoint.toLowerCase().includes(entity) ||
          skill.name.toLowerCase().includes(entity)
        ) {
          score += 0.3
        }
      }
    }

    // 名称相似度
    const nameSimilarity = stringSimilarity(input, skill.name)
    score += nameSimilarity * 0.2

    // 描述相似度
    if (skill.description) {
      const descSimilarity = stringSimilarity(input, skill.description)
      score += descSimilarity * 0.2
    }

    if (score > 0) {
      candidates.push({ skill, score })
    }
  }

  // 按分数排序
  candidates.sort((a, b) => b.score - a.score)

  if (candidates.length === 0) {
    // 如果没有匹配，返回第一个作为默认
    return {
      skill: skills[0],
      confidence: 0.1,
      matchedParams: extractedParams,
      missingRequired: skills[0].parameters
        .filter((p) => p.required && !extractedParams[p.name])
        .map((p) => p.name),
    }
  }

  const best = candidates[0]

  // 检查必填参数
  const missingRequired = best.skill.parameters
    .filter((p) => p.required && !extractedParams[p.name])
    .map((p) => p.name)

  return {
    skill: best.skill,
    confidence: Math.min(best.score, 1),
    matchedParams: extractedParams,
    missingRequired,
  }
}

/**
 * 根据名称模糊搜索Skill
 */
export function findSkillByName(
  name: string,
  skills: SkillDefinition[]
): SkillDefinition | undefined {
  const lowerName = name.toLowerCase()

  // 精确匹配
  const exact = skills.find((s) => s.name.toLowerCase() === lowerName)
  if (exact) return exact

  // 包含匹配
  const contains = skills.find(
    (s) =>
      s.name.toLowerCase().includes(lowerName) ||
      lowerName.includes(s.name.toLowerCase())
  )
  if (contains) return contains

  // 部分匹配
  const partial = skills.find((s) => {
    const words = lowerName.split(/\s+/)
    return words.some((word) => s.name.toLowerCase().includes(word))
  })

  return partial
}
