/**
 * Test Case IPC Handlers
 *
 * Handles test case management, execution, and generation
 */

import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import { testCaseRepository } from '../repositories/test-case-repository'
import { apiRepository } from '../repositories/api-repository'
import { executionRepository } from '../repositories/execution-repository'
import { executionEngine } from '../services/execution/execution-engine'
import { caseGenerator } from '../services/testcase/case-generator'
import type {
  TestCaseDefinition,
  TestCaseFilter,
  ExecutionOptions,
  BatchExecutionOptions,
  CaseGenerationOptions,
  ExecutionFilter,
} from '../../shared/types'

export function registerTestCaseHandlers(): void {
  // List test cases
  ipcMain.handle('testcase:list', async (_, filter?: TestCaseFilter) => {
    return testCaseRepository.list(filter)
  })

  // Get single test case
  ipcMain.handle('testcase:get', async (_, id: string) => {
    return testCaseRepository.getById(id)
  })

  // Create test case
  ipcMain.handle(
    'testcase:create',
    async (_, testCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>) => {
      return testCaseRepository.create(testCase)
    }
  )

  // Batch create test cases
  ipcMain.handle(
    'testcase:createMany',
    async (_, testCases: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>[]) => {
      return testCaseRepository.createMany(testCases)
    }
  )

  // Update test case
  ipcMain.handle(
    'testcase:update',
    async (_, id: string, updates: Partial<TestCaseDefinition>) => {
      return testCaseRepository.update(id, updates)
    }
  )

  // Delete test case
  ipcMain.handle('testcase:delete', async (_, id: string) => {
    return testCaseRepository.delete(id)
  })

  // Import from file
  ipcMain.handle('testcase:importFile', async () => {
    try {
      const result = await dialog.showOpenDialog({
        title: '导入测试用例',
        filters: [
          { name: 'JSON文件', extensions: ['json'] },
          { name: '所有文件', extensions: ['*'] },
        ],
        properties: ['openFile'],
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true }
      }

      const filePath = result.filePaths[0]
      const content = fs.readFileSync(filePath, 'utf-8')

      return await importTestCasesFromJSON(content)
    } catch (error) {
      return {
        canceled: false,
        count: 0,
        error: error instanceof Error ? error.message : '导入失败',
      }
    }
  })

  // Import from JSON string
  ipcMain.handle('testcase:importJSON', async (_, content: string) => {
    return await importTestCasesFromJSON(content)
  })

  // Execute single test case
  ipcMain.handle('testcase:execute', async (_, id: string, options: ExecutionOptions) => {
    console.log('[TestCase:Execute] Starting execution for test case:', id)
    console.log('[TestCase:Execute] Options:', JSON.stringify(options, null, 2))

    const testCase = testCaseRepository.getById(id)
    if (!testCase) {
      console.error('[TestCase:Execute] Test case not found:', id)
      throw new Error(`Test case not found: ${id}`)
    }

    console.log('[TestCase:Execute] Found test case:', testCase.name)
    console.log('[TestCase:Execute] Steps count:', testCase.steps.length)
    console.log('[TestCase:Execute] Steps:', JSON.stringify(testCase.steps, null, 2))

    try {
      const result = await executionEngine.execute(testCase, options)
      console.log('[TestCase:Execute] Execution completed:', result.status)
      return result
    } catch (error) {
      console.error('[TestCase:Execute] Execution failed:', error)
      throw error
    }
  })

  // Execute batch
  ipcMain.handle(
    'testcase:executeBatch',
    async (_, ids: string[], options: BatchExecutionOptions) => {
      const testCases = ids
        .map((id) => testCaseRepository.getById(id))
        .filter((tc): tc is TestCaseDefinition => tc !== null)

      if (testCases.length === 0) {
        throw new Error('No valid test cases found')
      }

      return executionEngine.executeBatch(testCases, options)
    }
  )

  // Generate test cases using LLM
  ipcMain.handle(
    'testcase:generate',
    async (_, apiId: string, options: CaseGenerationOptions) => {
      const api = apiRepository.getById(apiId)
      if (!api) {
        throw new Error(`API not found: ${apiId}`)
      }
      return caseGenerator.generate(api, options)
    }
  )

  // Get all tags
  ipcMain.handle('testcase:getTags', async () => {
    return testCaseRepository.getTags()
  })

  // List recent executions (individual test case runs)
  ipcMain.handle(
    'execution:listRecent',
    async (_, limit?: number) => {
      return executionRepository.listRecent(limit || 50)
    }
  )

  // Get execution by ID
  ipcMain.handle(
    'execution:get',
    async (_, id: string) => {
      return executionRepository.getById(id)
    }
  )

  // List executions with filter
  ipcMain.handle(
    'execution:listByFilter',
    async (_, filter: {
      status?: ('pending' | 'running' | 'passed' | 'failed')[]
      startDate?: number
      endDate?: number
      search?: string
      limit?: number
    }) => {
      return executionRepository.listByFilter(filter)
    }
  )

  // List executions with pagination
  ipcMain.handle(
    'execution:listPaginated',
    async (_, filter: ExecutionFilter) => {
      console.log('[IPC:execution:listPaginated] Filter:', filter)
      const result = executionRepository.listPaginated(filter)
      console.log('[IPC:execution:listPaginated] Result:', { total: result.total, dataCount: result.data.length })
      return result
    }
  )

  // Get execution statistics
  ipcMain.handle(
    'execution:getStats',
    async () => {
      return executionRepository.getStats()
    }
  )

  // Delete execution
  ipcMain.handle(
    'execution:delete',
    async (_, id: string) => {
      return executionRepository.delete(id)
    }
  )

  // Delete all executions
  ipcMain.handle(
    'execution:deleteAll',
    async () => {
      return executionRepository.deleteAll()
    }
  )
}

// Helper function to import test cases from JSON
async function importTestCasesFromJSON(
  content: string
): Promise<{ canceled: boolean; count?: number; error?: string }> {
  try {
    const data = JSON.parse(content)

    // Support both array and object with testCases property
    const testCasesData = Array.isArray(data) ? data : data.testCases

    if (!Array.isArray(testCasesData)) {
      return {
        canceled: false,
        count: 0,
        error: 'JSON格式无效：应为测试用例数组或包含testCases属性的对象',
      }
    }

    // Validate and transform test cases
    const validTestCases: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>[] = []

    for (const tc of testCasesData) {
      // Basic validation
      if (!tc.name || !Array.isArray(tc.steps)) {
        continue
      }

      // Transform steps (support both old skillId/skillName and new apiId/apiName)
      const steps = tc.steps.map((step: Record<string, unknown>, index: number) => ({
        order: step.order ?? index,
        apiId: step.apiId || step.skillId || '',
        apiName: step.apiName || step.skillName || '',
        description: step.description || '',
        parameters: step.parameters || {},
        assertions: Array.isArray(step.assertions) ? step.assertions : [],
        extractVariables: step.extractVariables,
      }))

      validTestCases.push({
        name: tc.name,
        description: tc.description || null,
        steps,
        tags: Array.isArray(tc.tags) ? tc.tags : [],
      })
    }

    if (validTestCases.length === 0) {
      return {
        canceled: false,
        count: 0,
        error: '未找到有效的测试用例',
      }
    }

    const count = testCaseRepository.createMany(validTestCases)

    return {
      canceled: false,
      count,
    }
  } catch (error) {
    return {
      canceled: false,
      count: 0,
      error: error instanceof Error ? error.message : 'JSON解析失败',
    }
  }
}
