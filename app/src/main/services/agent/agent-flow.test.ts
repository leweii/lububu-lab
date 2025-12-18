import { describe, it, expect } from 'vitest'
import { parseIntent } from './intent-parser'
import { matchSkill, findSkillByName } from './skill-matcher'
import type { SkillDefinition } from '../../../shared/types/skill'
import type { ExecutionContext } from '../../../shared/types/agent'

/**
 * Agent Flow Integration Tests
 *
 * These tests verify the end-to-end flow of:
 * 1. User input -> Intent parsing
 * 2. Intent -> Skill matching
 * 3. Parameter extraction
 * 4. Context management
 */

// Mock skills for integration testing
const mockSkills: SkillDefinition[] = [
  {
    id: 'recipe-create',
    name: '创建菜谱',
    description: '创建一个新的菜谱',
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
  },
  {
    id: 'recipe-get',
    name: '查询菜谱',
    description: '查询菜谱信息',
    category: 'recipe',
    parameters: [
      { name: 'id', type: 'string', in: 'path', required: true, description: '菜谱ID' },
    ],
    api: {
      method: 'GET',
      endpoint: '/api/recipes/{id}',
      headers: {},
    },
    response: { successCodes: [200], keyFields: ['id'] },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'recipe-delete',
    name: '删除菜谱',
    description: '删除指定的菜谱',
    category: 'recipe',
    parameters: [
      { name: 'id', type: 'string', in: 'path', required: true, description: '菜谱ID' },
    ],
    api: {
      method: 'DELETE',
      endpoint: '/api/recipes/{id}',
      headers: {},
    },
    response: { successCodes: [200, 204], keyFields: [] },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
]

describe('Agent Flow Integration Tests', () => {
  describe('Create Recipe Flow', () => {
    it('should handle full create recipe flow', () => {
      const userInput = '创建一个名叫红烧肉的菜谱，价格45元'

      // Step 1: Parse intent
      const { intent, confidence: intentConfidence } = parseIntent(userInput)
      expect(intent.type).toBe('call_api')
      expect(intentConfidence).toBeGreaterThan(0.5)

      // Step 2: Extract parameters from input
      const params = (intent as { parameters: Record<string, unknown> }).parameters
      expect(params.price).toBe(45)

      // Step 3: Match skill
      const match = matchSkill(userInput, mockSkills, params)
      expect(match).not.toBeNull()
      expect(match!.skill.api.method).toBe('POST')
      expect(match!.skill.name).toBe('创建菜谱')
    })

    it('should identify missing required parameters', () => {
      const userInput = '创建一个菜谱'

      const { intent } = parseIntent(userInput)
      const params = (intent as { parameters: Record<string, unknown> }).parameters

      const match = matchSkill(userInput, mockSkills, params)
      expect(match).not.toBeNull()
      expect(match!.missingRequired).toContain('name')
    })
  })

  describe('Query Recipe Flow', () => {
    it('should handle query recipe flow with ID', () => {
      const userInput = '查询ID为123的菜谱'

      // Step 1: Parse intent
      const { intent } = parseIntent(userInput)
      expect(intent.type).toBe('call_api')

      // Step 2: Extract parameters
      const params = (intent as { parameters: Record<string, unknown> }).parameters
      expect(params.id).toBe('123')

      // Step 3: Match skill
      const match = matchSkill(userInput, mockSkills, params)
      expect(match).not.toBeNull()
      expect(match!.skill.api.method).toBe('GET')
      expect(match!.missingRequired).toHaveLength(0)
    })
  })

  describe('Delete Recipe Flow', () => {
    it('should handle delete recipe flow', () => {
      const userInput = '删除ID为456的菜谱'

      const { intent } = parseIntent(userInput)
      const params = (intent as { parameters: Record<string, unknown> }).parameters

      const match = matchSkill(userInput, mockSkills, params)
      expect(match).not.toBeNull()
      expect(match!.skill.api.method).toBe('DELETE')
      expect(params.id).toBe('456')
    })
  })

  describe('Context Flow', () => {
    it('should simulate multi-step conversation with context', () => {
      // Simulate a multi-step conversation
      const context: ExecutionContext = {
        variables: {},
        history: [],
      }

      // Step 1: Create recipe
      const createResult = {
        apiId: 'recipe-create',
        apiName: '创建菜谱',
        request: {
          method: 'POST' as const,
          url: '/api/recipes',
          body: JSON.stringify({ name: '红烧肉', price: 45 }),
        },
        response: {
          status: 201,
          statusText: 'Created',
          body: { id: 'recipe-789', name: '红烧肉', price: 45 },
          duration: 150,
        },
        success: true,
      }

      // Update context with creation result
      context.lastResponse = createResult.response.body
      context.history.push({ messageId: 'msg1', apiCall: createResult })

      // Step 2: Use last response ID for query
      const queryInput = '查询刚创建的菜谱'

      // In a real scenario, we'd extract ID from lastResponse
      const lastId = (context.lastResponse as { id: string }).id
      expect(lastId).toBe('recipe-789')

      // Step 3: Query using the ID
      const queryMatch = matchSkill(queryInput, mockSkills, { id: lastId })
      expect(queryMatch).not.toBeNull()
      expect(queryMatch!.matchedParams.id).toBe('recipe-789')
    })

    it('should support variable storage and retrieval', () => {
      const context: ExecutionContext = {
        variables: {},
        history: [],
      }

      // Store a variable
      context.variables['baseUrl'] = 'http://api.example.com'
      context.variables['authToken'] = 'bearer-token-123'

      // Retrieve and use variables
      expect(context.variables['baseUrl']).toBe('http://api.example.com')
      expect(context.variables['authToken']).toBe('bearer-token-123')
    })
  })

  describe('Skill Finding by Name', () => {
    it('should find skill using @mention style reference', () => {
      // Simulate @创建菜谱 mention
      const mentionedName = '创建菜谱'
      const skill = findSkillByName(mentionedName, mockSkills)

      expect(skill).not.toBeUndefined()
      expect(skill!.id).toBe('recipe-create')
    })

    it('should find skill with partial name', () => {
      const skill = findSkillByName('查询', mockSkills)
      expect(skill).not.toBeUndefined()
      expect(skill!.name).toContain('查询')
    })
  })

  describe('Edge Cases', () => {
    it('should handle ambiguous input gracefully', () => {
      const ambiguousInput = '帮我处理一下菜谱'

      const { intent, confidence } = parseIntent(ambiguousInput)
      // Should fall back to call_api with low confidence
      expect(intent.type).toBe('call_api')
      expect(confidence).toBeLessThanOrEqual(0.5)
    })

    it('should handle empty skill list', () => {
      const match = matchSkill('创建菜谱', [])
      expect(match).toBeNull()
    })

    it('should handle special characters in input', () => {
      const inputWithSpecialChars = '创建一个名叫「测试菜谱」的菜品'

      const { intent } = parseIntent(inputWithSpecialChars)
      expect(intent.type).toBe('call_api')

      const match = matchSkill(inputWithSpecialChars, mockSkills)
      expect(match).not.toBeNull()
    })
  })
})
