/**
 * Test Case Store
 *
 * Zustand store for managing test cases and execution state
 */

import { create } from 'zustand'
import type {
  TestCaseDefinition,
  TestCaseFilter,
  ExecutionResult,
  GeneratedTestCase,
  ExecutionOptions,
  BatchExecutionOptions,
  CaseGenerationOptions,
} from '../../shared/types'

interface TestCaseState {
  // Data
  testCases: TestCaseDefinition[]
  selectedTestCase: TestCaseDefinition | null
  selectedTestCaseIds: string[] // Multi-select support
  executionResults: ExecutionResult[]
  generatedCases: GeneratedTestCase[]
  tags: string[]

  // UI State
  loading: boolean
  executing: boolean
  generating: boolean
  error: string | null

  // Filter state
  filter: TestCaseFilter

  // Actions
  loadTestCases: () => Promise<void>
  loadTags: () => Promise<void>
  selectTestCase: (id: string | null) => Promise<void>
  // Multi-select actions
  toggleSelectTestCase: (id: string, mode: 'single' | 'toggle' | 'range') => void
  clearSelection: () => void
  combineSelectedTestCases: (name: string) => Promise<TestCaseDefinition | null>
  createTestCase: (testCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>) => Promise<TestCaseDefinition>
  updateTestCase: (id: string, updates: Partial<TestCaseDefinition>) => Promise<boolean>
  deleteTestCase: (id: string) => Promise<boolean>
  setFilter: (filter: TestCaseFilter) => void

  // Import
  importFromFile: () => Promise<{ canceled: boolean; count?: number; error?: string }>
  importFromJSON: (content: string) => Promise<{ count: number; error?: string }>

  // Execution
  executeTestCase: (id: string, options: ExecutionOptions) => Promise<ExecutionResult>
  executeBatch: (ids: string[], options: BatchExecutionOptions) => Promise<ExecutionResult[]>

  // Generation
  generateTestCases: (apiId: string, options: CaseGenerationOptions) => Promise<void>
  acceptGeneratedCase: (index: number) => void
  rejectGeneratedCase: (index: number) => void
  acceptAllGenerated: () => void
  importAcceptedCases: () => Promise<number>
  clearGeneratedCases: () => void

  // Error handling
  clearError: () => void
}

export const useTestCaseStore = create<TestCaseState>((set, get) => ({
  // Initial state
  testCases: [],
  selectedTestCase: null,
  selectedTestCaseIds: [],
  executionResults: [],
  generatedCases: [],
  tags: [],
  loading: false,
  executing: false,
  generating: false,
  error: null,
  filter: {},

  // Load all test cases
  loadTestCases: async () => {
    set({ loading: true, error: null })
    try {
      const { filter } = get()
      const testCases = await window.api.testcase.list(filter)
      set({ testCases, loading: false })
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : '加载测试用例失败',
      })
    }
  },

  // Load all tags
  loadTags: async () => {
    try {
      const tags = await window.api.testcase.getTags()
      set({ tags })
    } catch (error) {
      console.error('Failed to load tags:', error)
    }
  },

  // Select a test case
  selectTestCase: async (id: string | null) => {
    if (!id) {
      set({ selectedTestCase: null })
      return
    }

    try {
      const testCase = await window.api.testcase.get(id)
      set({ selectedTestCase: testCase })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '获取测试用例失败',
      })
    }
  },

  // Toggle multi-select for a test case
  toggleSelectTestCase: (id: string, mode: 'single' | 'toggle' | 'range') => {
    const { selectedTestCaseIds, testCases } = get()

    if (mode === 'single') {
      // Single click - select only this one
      set({ selectedTestCaseIds: [id] })
    } else if (mode === 'toggle') {
      // Cmd/Ctrl click - toggle individual selection
      if (selectedTestCaseIds.includes(id)) {
        set({ selectedTestCaseIds: selectedTestCaseIds.filter((i) => i !== id) })
      } else {
        set({ selectedTestCaseIds: [...selectedTestCaseIds, id] })
      }
    } else if (mode === 'range') {
      // Shift click - select range
      if (selectedTestCaseIds.length === 0) {
        set({ selectedTestCaseIds: [id] })
      } else {
        const lastSelectedId = selectedTestCaseIds[selectedTestCaseIds.length - 1]
        const testCaseIds = testCases.map((tc) => tc.id)
        const lastIndex = testCaseIds.indexOf(lastSelectedId)
        const currentIndex = testCaseIds.indexOf(id)

        if (lastIndex !== -1 && currentIndex !== -1) {
          const start = Math.min(lastIndex, currentIndex)
          const end = Math.max(lastIndex, currentIndex)
          const rangeIds = testCaseIds.slice(start, end + 1)
          // Merge with existing selection
          const merged = [...new Set([...selectedTestCaseIds, ...rangeIds])]
          set({ selectedTestCaseIds: merged })
        } else {
          set({ selectedTestCaseIds: [id] })
        }
      }
    }
  },

  // Clear multi-selection
  clearSelection: () => {
    set({ selectedTestCaseIds: [] })
  },

  // Combine selected test cases into one
  combineSelectedTestCases: async (name: string) => {
    const { selectedTestCaseIds, testCases } = get()

    if (selectedTestCaseIds.length < 2) {
      set({ error: 'Please select at least 2 test cases to combine' })
      return null
    }

    // Get selected test cases in order
    const selectedCases = selectedTestCaseIds
      .map((id) => testCases.find((tc) => tc.id === id))
      .filter((tc): tc is TestCaseDefinition => tc !== undefined)

    if (selectedCases.length < 2) {
      set({ error: 'Could not find selected test cases' })
      return null
    }

    // Combine all steps, renumbering the order
    let stepOrder = 0
    const combinedSteps = selectedCases.flatMap((tc) =>
      tc.steps.map((step) => ({
        ...step,
        order: stepOrder++,
        description: step.description || `From: ${tc.name}`,
      }))
    )

    // Combine tags (unique)
    const combinedTags = [...new Set(selectedCases.flatMap((tc) => tc.tags))]

    // Create combined test case
    const combinedCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'> = {
      name,
      description: `Combined from: ${selectedCases.map((tc) => tc.name).join(', ')}`,
      steps: combinedSteps,
      tags: combinedTags,
    }

    try {
      const created = await get().createTestCase(combinedCase)
      // Clear selection after successful combine
      set({ selectedTestCaseIds: [] })
      return created
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to combine test cases',
      })
      return null
    }
  },

  // Create test case
  createTestCase: async (testCase) => {
    try {
      const created = await window.api.testcase.create(testCase)
      const { testCases } = get()
      set({ testCases: [created, ...testCases] })
      return created
    } catch (error) {
      const message = error instanceof Error ? error.message : '创建测试用例失败'
      set({ error: message })
      throw new Error(message)
    }
  },

  // Update test case
  updateTestCase: async (id, updates) => {
    try {
      const success = await window.api.testcase.update(id, updates)
      if (success) {
        await get().loadTestCases()
        // Refresh selected if it was updated
        const { selectedTestCase } = get()
        if (selectedTestCase?.id === id) {
          await get().selectTestCase(id)
        }
      }
      return success
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '更新测试用例失败',
      })
      return false
    }
  },

  // Delete test case
  deleteTestCase: async (id) => {
    try {
      const success = await window.api.testcase.delete(id)
      if (success) {
        const { testCases, selectedTestCase } = get()
        set({
          testCases: testCases.filter((tc) => tc.id !== id),
          selectedTestCase: selectedTestCase?.id === id ? null : selectedTestCase,
        })
      }
      return success
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '删除测试用例失败',
      })
      return false
    }
  },

  // Set filter
  setFilter: (filter) => {
    set({ filter })
    get().loadTestCases()
  },

  // Import from file
  importFromFile: async () => {
    try {
      const result = await window.api.testcase.importFile()
      if (!result.canceled && result.count && result.count > 0) {
        await get().loadTestCases()
        await get().loadTags()
      }
      return result
    } catch (error) {
      return {
        canceled: false,
        count: 0,
        error: error instanceof Error ? error.message : '导入失败',
      }
    }
  },

  // Import from JSON
  importFromJSON: async (content) => {
    try {
      const result = await window.api.testcase.importJSON(content)
      if (result.count > 0) {
        await get().loadTestCases()
        await get().loadTags()
      }
      return result
    } catch (error) {
      return {
        count: 0,
        error: error instanceof Error ? error.message : '导入失败',
      }
    }
  },

  // Execute single test case
  executeTestCase: async (id, options) => {
    set({ executing: true, error: null })
    try {
      const result = await window.api.testcase.execute(id, options)
      const { executionResults } = get()
      set({
        executing: false,
        executionResults: [result, ...executionResults.slice(0, 49)], // Keep last 50
      })
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : '执行失败'
      set({ executing: false, error: message })
      throw new Error(message)
    }
  },

  // Execute batch
  executeBatch: async (ids, options) => {
    set({ executing: true, error: null })
    try {
      const results = await window.api.testcase.executeBatch(ids, options)
      const { executionResults } = get()
      set({
        executing: false,
        executionResults: [...results, ...executionResults].slice(0, 100),
      })
      return results
    } catch (error) {
      const message = error instanceof Error ? error.message : '批量执行失败'
      set({ executing: false, error: message })
      throw new Error(message)
    }
  },

  // Generate test cases
  generateTestCases: async (apiId, options) => {
    set({ generating: true, error: null, generatedCases: [] })
    try {
      const cases = await window.api.testcase.generate(apiId, options)
      set({ generating: false, generatedCases: cases })
    } catch (error) {
      set({
        generating: false,
        error: error instanceof Error ? error.message : '生成测试用例失败',
      })
    }
  },

  // Accept generated case
  acceptGeneratedCase: (index) => {
    const { generatedCases } = get()
    const updated = [...generatedCases]
    if (updated[index]) {
      updated[index] = { ...updated[index], accepted: true }
      set({ generatedCases: updated })
    }
  },

  // Reject generated case
  rejectGeneratedCase: (index) => {
    const { generatedCases } = get()
    const updated = [...generatedCases]
    if (updated[index]) {
      updated[index] = { ...updated[index], accepted: false }
      set({ generatedCases: updated })
    }
  },

  // Accept all generated cases
  acceptAllGenerated: () => {
    const { generatedCases } = get()
    set({
      generatedCases: generatedCases.map((c) => ({ ...c, accepted: true })),
    })
  },

  // Import accepted cases
  importAcceptedCases: async () => {
    const { generatedCases } = get()
    const accepted = generatedCases.filter((c) => c.accepted === true)

    if (accepted.length === 0) return 0

    // Convert to create format (remove generation metadata)
    const toCreate = accepted.map((c) => ({
      name: c.name,
      description: c.description,
      steps: c.steps,
      tags: c.tags,
    }))

    const count = await window.api.testcase.createMany(toCreate)

    if (count > 0) {
      await get().loadTestCases()
      await get().loadTags()
      set({ generatedCases: [] })
    }

    return count
  },

  // Clear generated cases
  clearGeneratedCases: () => {
    set({ generatedCases: [] })
  },

  // Clear error
  clearError: () => {
    set({ error: null })
  },
}))
