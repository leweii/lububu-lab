import { create } from 'zustand'
import type { ApiDefinition, ApiSkeleton, ApiFilter, CategoryStats, ParseResult } from '../../shared/types/api'

interface ApiState {
  // Data state
  apis: ApiDefinition[]
  categories: CategoryStats[]
  totalCount: number

  // Filter state
  filter: ApiFilter

  // UI state
  loading: boolean
  error: string | null
  selectedApiId: string | null
  editingApi: ApiDefinition | null

  // Import state
  importModalVisible: boolean
  importLoading: boolean
  importResult: (ParseResult & { formatName?: string }) | null

  // Test state
  testPanelVisible: boolean
  testingApiId: string | null

  // Actions
  setFilter: (filter: Partial<ApiFilter>) => void
  setSelectedApiId: (id: string | null) => void
  setEditingApi: (api: ApiDefinition | null) => void
  setImportModalVisible: (visible: boolean) => void
  setImportResult: (result: (ParseResult & { formatName?: string }) | null) => void
  setTestPanelVisible: (visible: boolean) => void
  setTestingApiId: (id: string | null) => void

  // Async operations
  loadApis: () => Promise<void>
  loadCategories: () => Promise<void>
  createApi: (skeleton: ApiSkeleton) => Promise<ApiDefinition>
  createManyApis: (skeletons: ApiSkeleton[]) => Promise<number>
  updateApi: (id: string, updates: Partial<ApiDefinition>) => Promise<boolean>
  deleteApi: (id: string) => Promise<boolean>
  importFromFile: () => Promise<void>
  parseContent: (content: string) => Promise<ParseResult & { formatName: string }>
  parseCurl: (curlCommand: string) => Promise<ParseResult>
}

export const useApiStore = create<ApiState>((set, get) => ({
  // Initial state
  apis: [],
  categories: [],
  totalCount: 0,
  filter: {},
  loading: false,
  error: null,
  selectedApiId: null,
  editingApi: null,
  importModalVisible: false,
  importLoading: false,
  importResult: null,
  testPanelVisible: false,
  testingApiId: null,

  // Simple state updates
  setFilter: (filter) => {
    set((state) => ({ filter: { ...state.filter, ...filter } }))
    // Reload on filter change
    get().loadApis()
  },

  setSelectedApiId: (id) => set({ selectedApiId: id }),

  setEditingApi: (api) => set({ editingApi: api }),

  setImportModalVisible: (visible) => set({
    importModalVisible: visible,
    // Clear import result when closing
    ...(visible ? {} : { importResult: null })
  }),

  setImportResult: (result) => set({ importResult: result }),

  setTestPanelVisible: (visible) => set({ testPanelVisible: visible }),

  setTestingApiId: (id) => set({ testingApiId: id }),

  // Load APIs list
  loadApis: async () => {
    set({ loading: true, error: null })
    try {
      const { filter } = get()
      const apis = await window.api.api.list(filter)
      const totalCount = await window.api.api.count()
      set({ apis, totalCount, loading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load',
        loading: false
      })
    }
  },

  // Load category statistics
  loadCategories: async () => {
    try {
      const categories = await window.api.api.getCategoryStats()
      set({ categories })
    } catch (error) {
      console.error('Failed to load categories:', error)
    }
  },

  // Create single API
  createApi: async (skeleton) => {
    const api = await window.api.api.create(skeleton)
    // Refresh list
    await get().loadApis()
    await get().loadCategories()
    return api
  },

  // Batch create APIs
  createManyApis: async (skeletons) => {
    const count = await window.api.api.createMany(skeletons)
    // Refresh list
    await get().loadApis()
    await get().loadCategories()
    return count
  },

  // Update API
  updateApi: async (id, updates) => {
    const success = await window.api.api.update(id, updates)
    if (success) {
      // Refresh list
      await get().loadApis()
      await get().loadCategories()
    }
    return success
  },

  // Delete API
  deleteApi: async (id) => {
    const success = await window.api.api.delete(id)
    if (success) {
      // Clear selection if deleted item was selected
      const { selectedApiId, editingApi } = get()
      if (selectedApiId === id) {
        set({ selectedApiId: null })
      }
      if (editingApi?.id === id) {
        set({ editingApi: null })
      }
      // Refresh list
      await get().loadApis()
      await get().loadCategories()
    }
    return success
  },

  // Import from file
  importFromFile: async () => {
    set({ importLoading: true })
    try {
      const result = await window.api.api.importFile()
      if (!result.canceled) {
        const apis = result.apis || []
        set({
          importResult: {
            format: result.format || 'unknown',
            apis,
            skills: apis, // Legacy alias
            errors: result.errors || [],
            warnings: result.warnings || [],
            formatName: result.formatName,
          },
          importModalVisible: true,
        })
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Import failed'
      })
    } finally {
      set({ importLoading: false })
    }
  },

  // Parse text content
  parseContent: async (content) => {
    return window.api.api.parseContent(content)
  },

  // Parse cURL command
  parseCurl: async (curlCommand) => {
    return window.api.api.parseCurl(curlCommand)
  },
}))

// Legacy alias for backward compatibility
export const useSkillStore = useApiStore
