import { create } from 'zustand'
import type { SkillDefinition, SkillSkeleton, SkillFilter, CategoryStats, ParseResult } from '../../shared/types/skill'

interface SkillState {
  // 数据状态
  skills: SkillDefinition[]
  categories: CategoryStats[]
  totalCount: number

  // 筛选状态
  filter: SkillFilter

  // UI状态
  loading: boolean
  error: string | null
  selectedSkillId: string | null
  editingSkill: SkillDefinition | null

  // 导入状态
  importModalVisible: boolean
  importLoading: boolean
  importResult: (ParseResult & { formatName?: string }) | null

  // 测试状态
  testPanelVisible: boolean
  testingSkillId: string | null

  // Actions
  setFilter: (filter: Partial<SkillFilter>) => void
  setSelectedSkillId: (id: string | null) => void
  setEditingSkill: (skill: SkillDefinition | null) => void
  setImportModalVisible: (visible: boolean) => void
  setImportResult: (result: (ParseResult & { formatName?: string }) | null) => void
  setTestPanelVisible: (visible: boolean) => void
  setTestingSkillId: (id: string | null) => void

  // 异步操作
  loadSkills: () => Promise<void>
  loadCategories: () => Promise<void>
  createSkill: (skeleton: SkillSkeleton) => Promise<SkillDefinition>
  createManySkills: (skeletons: SkillSkeleton[]) => Promise<number>
  updateSkill: (id: string, updates: Partial<SkillDefinition>) => Promise<boolean>
  deleteSkill: (id: string) => Promise<boolean>
  importFromFile: () => Promise<void>
  parseContent: (content: string) => Promise<ParseResult & { formatName: string }>
  parseCurl: (curlCommand: string) => Promise<ParseResult>
}

export const useSkillStore = create<SkillState>((set, get) => ({
  // 初始状态
  skills: [],
  categories: [],
  totalCount: 0,
  filter: {},
  loading: false,
  error: null,
  selectedSkillId: null,
  editingSkill: null,
  importModalVisible: false,
  importLoading: false,
  importResult: null,
  testPanelVisible: false,
  testingSkillId: null,

  // 简单状态更新
  setFilter: (filter) => {
    set((state) => ({ filter: { ...state.filter, ...filter } }))
    // 筛选条件变化时重新加载
    get().loadSkills()
  },

  setSelectedSkillId: (id) => set({ selectedSkillId: id }),

  setEditingSkill: (skill) => set({ editingSkill: skill }),

  setImportModalVisible: (visible) => set({
    importModalVisible: visible,
    // 关闭时清除导入结果
    ...(visible ? {} : { importResult: null })
  }),

  setImportResult: (result) => set({ importResult: result }),

  setTestPanelVisible: (visible) => set({ testPanelVisible: visible }),

  setTestingSkillId: (id) => set({ testingSkillId: id }),

  // 加载Skills列表
  loadSkills: async () => {
    set({ loading: true, error: null })
    try {
      const { filter } = get()
      const skills = await window.api.skill.list(filter)
      const totalCount = await window.api.skill.count()
      set({ skills, totalCount, loading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '加载失败',
        loading: false
      })
    }
  },

  // 加载分类统计
  loadCategories: async () => {
    try {
      const categories = await window.api.skill.getCategoryStats()
      set({ categories })
    } catch (error) {
      console.error('加载分类失败:', error)
    }
  },

  // 创建单个Skill
  createSkill: async (skeleton) => {
    const skill = await window.api.skill.create(skeleton)
    // 刷新列表
    await get().loadSkills()
    await get().loadCategories()
    return skill
  },

  // 批量创建Skills
  createManySkills: async (skeletons) => {
    const count = await window.api.skill.createMany(skeletons)
    // 刷新列表
    await get().loadSkills()
    await get().loadCategories()
    return count
  },

  // 更新Skill
  updateSkill: async (id, updates) => {
    const success = await window.api.skill.update(id, updates)
    if (success) {
      // 刷新列表
      await get().loadSkills()
      await get().loadCategories()
    }
    return success
  },

  // 删除Skill
  deleteSkill: async (id) => {
    const success = await window.api.skill.delete(id)
    if (success) {
      // 如果删除的是当前选中的，清除选中状态
      const { selectedSkillId, editingSkill } = get()
      if (selectedSkillId === id) {
        set({ selectedSkillId: null })
      }
      if (editingSkill?.id === id) {
        set({ editingSkill: null })
      }
      // 刷新列表
      await get().loadSkills()
      await get().loadCategories()
    }
    return success
  },

  // 从文件导入
  importFromFile: async () => {
    set({ importLoading: true })
    try {
      const result = await window.api.skill.importFile()
      if (!result.canceled) {
        set({
          importResult: {
            format: result.format || 'unknown',
            skills: result.skills || [],
            errors: result.errors || [],
            warnings: result.warnings || [],
            formatName: result.formatName,
          },
          importModalVisible: true,
        })
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : '导入失败'
      })
    } finally {
      set({ importLoading: false })
    }
  },

  // 解析文本内容
  parseContent: async (content) => {
    return window.api.skill.parseContent(content)
  },

  // 解析cURL命令
  parseCurl: async (curlCommand) => {
    return window.api.skill.parseCurl(curlCommand)
  },
}))
