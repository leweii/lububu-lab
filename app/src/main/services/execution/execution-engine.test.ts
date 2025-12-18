/**
 * Execution Engine Tests
 *
 * Tests for body construction and parameter interpolation
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock dependencies before importing
vi.mock('../../repositories/api-repository', () => ({
  apiRepository: {
    getById: vi.fn(),
  },
}))

vi.mock('../../repositories/execution-repository', () => ({
  executionRepository: {
    create: vi.fn(() => ({ id: 'exec_123', startedAt: Date.now() })),
    updateStatus: vi.fn(),
    addStepResult: vi.fn(),
    updateResult: vi.fn(),
  },
}))

vi.mock('../http-client', () => ({
  sendRequest: vi.fn(),
}))

import { executionEngine } from './execution-engine'
import { apiRepository } from '../../repositories/api-repository'
import { sendRequest } from '../http-client'
import type { TestCaseDefinition, ApiDefinition } from '../../../shared/types'

describe('ExecutionEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Body Construction', () => {
    it('should construct body with named parameters like "items"', async () => {
      // This is the user's actual test case scenario
      const mockApi: ApiDefinition = {
        id: 'api_1765784185637_zotnjfu8d',
        name: 'PUT /v2/item/line-build/structure/bulk-get',
        description: 'Bulk get item line build structure',
        category: 'item',
        api: {
          method: 'PUT',
          endpoint: '/v2/item/line-build/structure/bulk-get',
          headers: { 'Content-Type': 'application/json' },
        },
        parameters: [
          {
            name: 'items',
            in: 'body',
            type: 'array',
            required: true,
            description: 'List of items to get',
          },
        ],
        response: { successCodes: [200], keyFields: [] },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const testCase: TestCaseDefinition = {
        id: 'tc_123',
        name: 'Test bulk get',
        description: 'Test bulk get item line build structure',
        steps: [
          {
            order: 0,
            apiId: 'api_1765784185637_zotnjfu8d',
            apiName: 'PUT /v2/item/line-build/structure/bulk-get',
            description: 'Get line build structure',
            parameters: {
              items: [
                {
                  request_id: 'ABC',
                  item_number: '8009320',
                },
              ],
            },
            assertions: [
              {
                type: 'status_code',
                field: 'status',
                expected: 200,
              },
            ],
          },
        ],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      vi.mocked(apiRepository.getById).mockReturnValue(mockApi)
      vi.mocked(sendRequest).mockResolvedValue({
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '{"success": true}',
        duration: 100,
      })

      await executionEngine.execute(testCase, {
        baseUrl: 'https://localhost:8096',
        stopOnFailure: true,
      })

      // Verify the request body was constructed correctly
      expect(sendRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'PUT',
          url: 'https://localhost:8096/v2/item/line-build/structure/bulk-get',
          body: JSON.stringify({
            items: [{ request_id: 'ABC', item_number: '8009320' }],
          }),
        })
      )
    })

    it('should use generic "body" parameter value directly', async () => {
      const mockApi: ApiDefinition = {
        id: 'api_generic_body',
        name: 'POST /api/data',
        description: 'Generic API',
        category: 'data',
        api: {
          method: 'POST',
          endpoint: '/api/data',
          headers: { 'Content-Type': 'application/json' },
        },
        parameters: [
          {
            name: 'body',
            in: 'body',
            type: 'object',
            required: true,
            description: 'Request body',
          },
        ],
        response: { successCodes: [200], keyFields: [] },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const testCase: TestCaseDefinition = {
        id: 'tc_generic',
        name: 'Test generic body',
        description: null,
        steps: [
          {
            order: 0,
            apiId: 'api_generic_body',
            apiName: 'POST /api/data',
            description: 'Post data',
            parameters: {
              body: { foo: 'bar', nested: { value: 123 } },
            },
            assertions: [],
          },
        ],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      vi.mocked(apiRepository.getById).mockReturnValue(mockApi)
      vi.mocked(sendRequest).mockResolvedValue({
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '{}',
        duration: 50,
      })

      await executionEngine.execute(testCase, {
        baseUrl: 'https://api.example.com',
        stopOnFailure: false,
      })

      // Generic "body" parameter should be used directly
      expect(sendRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          body: JSON.stringify({ foo: 'bar', nested: { value: 123 } }),
        })
      )
    })

    it('should convert array-like objects back to arrays', async () => {
      // This tests the case where arrays are stored as objects with numeric keys
      const mockApi: ApiDefinition = {
        id: 'api_array_test',
        name: 'POST /api/items',
        description: 'Array test',
        category: 'items',
        api: {
          method: 'POST',
          endpoint: '/api/items',
          headers: {},
        },
        parameters: [
          {
            name: 'items',
            in: 'body',
            type: 'array',
            required: true,
            description: 'Items array',
          },
        ],
        response: { successCodes: [200], keyFields: [] },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const testCase: TestCaseDefinition = {
        id: 'tc_array',
        name: 'Test array conversion',
        description: null,
        steps: [
          {
            order: 0,
            apiId: 'api_array_test',
            apiName: 'POST /api/items',
            description: 'Post items',
            // Simulating array stored as object with numeric keys
            parameters: {
              items: {
                '0': { id: 1, name: 'first' },
                '1': { id: 2, name: 'second' },
              } as unknown as Array<{ id: number; name: string }>,
            },
            assertions: [],
          },
        ],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      vi.mocked(apiRepository.getById).mockReturnValue(mockApi)
      vi.mocked(sendRequest).mockResolvedValue({
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '{}',
        duration: 50,
      })

      await executionEngine.execute(testCase, {
        baseUrl: 'https://api.example.com',
        stopOnFailure: false,
      })

      // Array-like object should be converted to proper array
      expect(sendRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          body: JSON.stringify({
            items: [
              { id: 1, name: 'first' },
              { id: 2, name: 'second' },
            ],
          }),
        })
      )
    })

    it('should handle multiple body parameters', async () => {
      const mockApi: ApiDefinition = {
        id: 'api_multi_body',
        name: 'POST /api/complex',
        description: 'Multiple body params',
        category: 'complex',
        api: {
          method: 'POST',
          endpoint: '/api/complex',
          headers: {},
        },
        parameters: [
          { name: 'userId', in: 'body', type: 'string', required: true, description: '' },
          { name: 'action', in: 'body', type: 'string', required: true, description: '' },
          { name: 'metadata', in: 'body', type: 'object', required: false, description: '' },
        ],
        response: { successCodes: [200], keyFields: [] },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const testCase: TestCaseDefinition = {
        id: 'tc_multi',
        name: 'Test multiple params',
        description: null,
        steps: [
          {
            order: 0,
            apiId: 'api_multi_body',
            apiName: 'POST /api/complex',
            description: 'Complex request',
            parameters: {
              userId: 'user123',
              action: 'create',
              metadata: { source: 'test' },
            },
            assertions: [],
          },
        ],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      vi.mocked(apiRepository.getById).mockReturnValue(mockApi)
      vi.mocked(sendRequest).mockResolvedValue({
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '{}',
        duration: 50,
      })

      await executionEngine.execute(testCase, {
        baseUrl: 'https://api.example.com',
        stopOnFailure: false,
      })

      // Multiple params should all be included in the body
      expect(sendRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          body: JSON.stringify({
            userId: 'user123',
            action: 'create',
            metadata: { source: 'test' },
          }),
        })
      )
    })
  })

  describe('Variable Interpolation', () => {
    it('should interpolate variables in parameters', async () => {
      const mockApi: ApiDefinition = {
        id: 'api_var_test',
        name: 'GET /api/users/:id',
        description: 'Get user',
        category: 'users',
        api: {
          method: 'GET',
          endpoint: '/api/users/{userId}',
          headers: {},
        },
        parameters: [
          { name: 'userId', in: 'path', type: 'string', required: true, description: '' },
        ],
        response: { successCodes: [200], keyFields: [] },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const testCase: TestCaseDefinition = {
        id: 'tc_var',
        name: 'Test variables',
        description: null,
        steps: [
          {
            order: 0,
            apiId: 'api_var_test',
            apiName: 'GET /api/users/:id',
            description: 'Get user',
            parameters: {
              userId: '{{extractedUserId}}',
            },
            assertions: [],
          },
        ],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      vi.mocked(apiRepository.getById).mockReturnValue(mockApi)
      vi.mocked(sendRequest).mockResolvedValue({
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '{}',
        duration: 50,
      })

      // Note: This test shows the variable syntax - in real usage,
      // variables would be extracted from previous step responses
      await executionEngine.execute(testCase, {
        baseUrl: 'https://api.example.com',
        stopOnFailure: false,
      })

      expect(sendRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          // Variable not found, so template remains
          url: 'https://api.example.com/api/users/{{extractedUserId}}',
        })
      )
    })
  })
})
