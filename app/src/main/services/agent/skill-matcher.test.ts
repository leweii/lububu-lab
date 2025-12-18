import { describe, it, expect } from 'vitest'
import { matchSkill, findSkillByName } from './skill-matcher'
import type { SkillDefinition } from '../../../shared/types/skill'

// Mock skills for testing
const createMockSkill = (overrides: Partial<SkillDefinition> = {}): SkillDefinition => ({
  id: 'test-skill-1',
  name: '创建菜谱',
  description: '创建新的菜谱',
  category: 'recipe',
  parameters: [
    { name: 'name', type: 'string', in: 'body', required: true, description: '菜谱名称' },
    { name: 'price', type: 'number', in: 'body', required: false, description: '价格' },
  ],
  api: {
    method: 'POST',
    endpoint: '/api/recipes',
    headers: { 'Content-Type': 'application/json' },
  },
  response: { successCodes: [200, 201], keyFields: ['id'] },
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
})

const mockSkills: SkillDefinition[] = [
  createMockSkill(),
  createMockSkill({
    id: 'test-skill-2',
    name: '查询菜谱',
    description: '获取菜谱列表或单个菜谱',
    api: { method: 'GET', endpoint: '/api/recipes', headers: {} },
    parameters: [
      { name: 'id', type: 'string', in: 'query', required: false, description: '菜谱ID' },
    ],
  }),
  createMockSkill({
    id: 'test-skill-3',
    name: '删除菜谱',
    description: '删除指定菜谱',
    api: { method: 'DELETE', endpoint: '/api/recipes/{id}', headers: {} },
    parameters: [
      { name: 'id', type: 'string', in: 'path', required: true, description: '菜谱ID' },
    ],
  }),
  createMockSkill({
    id: 'test-skill-4',
    name: '创建用户',
    description: '创建新用户',
    category: 'user',
    api: { method: 'POST', endpoint: '/api/users', headers: {} },
    parameters: [
      { name: 'username', type: 'string', in: 'body', required: true, description: '用户名' },
    ],
  }),
]

describe('skill-matcher', () => {
  describe('matchSkill', () => {
    it('should return null for empty skills array', () => {
      const result = matchSkill('创建菜谱', [])
      expect(result).toBeNull()
    })

    it('should match skill by action keyword (创建 -> POST)', () => {
      const result = matchSkill('创建一个菜谱', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.skill.api.method).toBe('POST')
    })

    it('should match skill by action keyword (查询 -> GET)', () => {
      const result = matchSkill('查询菜谱列表', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.skill.api.method).toBe('GET')
    })

    it('should match skill by action keyword (删除 -> DELETE)', () => {
      const result = matchSkill('删除菜谱', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.skill.api.method).toBe('DELETE')
    })

    it('should match skill by entity keyword (菜谱)', () => {
      const result = matchSkill('创建菜谱', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.skill.api.endpoint).toContain('recipes')
    })

    it('should match skill by entity keyword (用户)', () => {
      const result = matchSkill('创建用户', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.skill.api.endpoint).toContain('users')
    })

    it('should identify missing required parameters', () => {
      const result = matchSkill('创建一个菜谱', mockSkills, {})
      expect(result).not.toBeNull()
      expect(result!.missingRequired).toContain('name')
    })

    it('should not include optional parameters in missingRequired', () => {
      const result = matchSkill('创建一个菜谱', mockSkills, { name: '红烧肉' })
      expect(result).not.toBeNull()
      expect(result!.missingRequired).not.toContain('price')
    })

    it('should return matched params in result', () => {
      const params = { name: '红烧肉', price: 45 }
      const result = matchSkill('创建一个菜谱', mockSkills, params)
      expect(result).not.toBeNull()
      expect(result!.matchedParams).toEqual(params)
    })

    it('should return confidence score between 0 and 1', () => {
      const result = matchSkill('创建一个菜谱', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.confidence).toBeGreaterThanOrEqual(0)
      expect(result!.confidence).toBeLessThanOrEqual(1)
    })

    it('should return first skill with low confidence when no match', () => {
      const result = matchSkill('做些完全不相关的事情', mockSkills)
      expect(result).not.toBeNull()
      expect(result!.confidence).toBeLessThanOrEqual(0.3)
    })
  })

  describe('findSkillByName', () => {
    it('should find skill by exact name match', () => {
      const result = findSkillByName('创建菜谱', mockSkills)
      expect(result).not.toBeUndefined()
      expect(result!.name).toBe('创建菜谱')
    })

    it('should find skill by case-insensitive match', () => {
      const skillsWithEnglish = [
        ...mockSkills,
        createMockSkill({ id: 'test-5', name: 'CreateRecipe' }),
      ]
      const result = findSkillByName('createrecipe', skillsWithEnglish)
      expect(result).not.toBeUndefined()
      expect(result!.name.toLowerCase()).toBe('createrecipe')
    })

    it('should find skill by partial name match', () => {
      const result = findSkillByName('菜谱', mockSkills)
      expect(result).not.toBeUndefined()
      expect(result!.name).toContain('菜谱')
    })

    it('should return undefined when no match found', () => {
      const result = findSkillByName('不存在的技能', mockSkills)
      expect(result).toBeUndefined()
    })

    it('should prefer exact match over partial match', () => {
      const result = findSkillByName('创建菜谱', mockSkills)
      expect(result).not.toBeUndefined()
      expect(result!.name).toBe('创建菜谱')
      expect(result!.id).toBe('test-skill-1')
    })
  })
})

describe('ExecutionContext', () => {
  // Test ExecutionContext structure and manipulation
  it('should have correct structure', () => {
    const context: { variables: Record<string, unknown>; history: unknown[]; lastResponse?: unknown } = {
      variables: { userId: '123', baseUrl: 'http://api.example.com' },
      history: [
        { messageId: 'msg1', apiCall: undefined },
        {
          messageId: 'msg2',
          apiCall: {
            skillId: 'skill-1',
            skillName: 'Test Skill',
            request: { method: 'GET', url: '/api/users' },
            response: { status: 200, statusText: 'OK', body: { id: '1' }, duration: 100 },
            success: true,
          }
        },
      ],
      lastResponse: { id: '1' },
    }

    expect(context.variables).toHaveProperty('userId')
    expect(context.history).toHaveLength(2)
    expect(context.lastResponse).toHaveProperty('id')
  })

  it('should support adding new variables', () => {
    const context: { variables: Record<string, unknown>; history: unknown[] } = {
      variables: {},
      history: [],
    }

    context.variables['newVar'] = 'value'
    expect(context.variables['newVar']).toBe('value')
  })

  it('should support tracking API call history', () => {
    const context: { variables: Record<string, unknown>; history: Array<{ messageId: string; apiCall?: unknown }> } = {
      variables: {},
      history: [],
    }

    context.history.push({
      messageId: 'msg1',
      apiCall: {
        skillId: 'test-skill',
        skillName: 'Test Skill',
        request: { method: 'POST', url: '/api/recipes' },
        response: { status: 201, statusText: 'Created', body: { id: 'recipe-1' }, duration: 150 },
        success: true,
      },
    })

    expect(context.history).toHaveLength(1)
    expect(context.history[0].apiCall).toHaveProperty('skillId', 'test-skill')
  })
})
