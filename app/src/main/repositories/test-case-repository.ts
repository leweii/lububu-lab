import { query, execute, get } from '../database'
import type { TestCaseDefinition, TestStep, TestCaseFilter } from '../../shared/types'

function generateId(): string {
  return `tc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 数据库行类型
interface TestCaseRow {
  id: string
  name: string
  description: string | null
  steps: string // JSON string
  tags: string | null // JSON array string
  created_at: number
  updated_at: number
}

// 将数据库行转换为业务对象
function rowToDefinition(row: TestCaseRow): TestCaseDefinition {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    steps: JSON.parse(row.steps) as TestStep[],
    tags: row.tags ? JSON.parse(row.tags) : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const testCaseRepository = {
  /**
   * 创建单个测试用例
   */
  create(
    testCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>
  ): TestCaseDefinition {
    const now = Date.now()
    const id = generateId()

    execute(
      `INSERT INTO test_cases (id, name, description, steps, tags, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        testCase.name,
        testCase.description,
        JSON.stringify(testCase.steps),
        JSON.stringify(testCase.tags),
        now,
        now,
      ]
    )

    return {
      ...testCase,
      id,
      createdAt: now,
      updatedAt: now,
    }
  },

  /**
   * 批量创建测试用例
   */
  createMany(
    testCases: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>[]
  ): number {
    const now = Date.now()
    let count = 0

    for (const testCase of testCases) {
      const id = generateId()
      execute(
        `INSERT INTO test_cases (id, name, description, steps, tags, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          testCase.name,
          testCase.description,
          JSON.stringify(testCase.steps),
          JSON.stringify(testCase.tags),
          now,
          now,
        ]
      )
      count++
    }

    return count
  },

  /**
   * 根据ID获取测试用例
   */
  getById(id: string): TestCaseDefinition | null {
    const row = get<TestCaseRow>('SELECT * FROM test_cases WHERE id = ?', [id])
    if (!row) return null
    return rowToDefinition(row)
  },

  /**
   * 列出所有测试用例（支持筛选）
   */
  list(filter?: TestCaseFilter): TestCaseDefinition[] {
    let sql = 'SELECT * FROM test_cases WHERE 1=1'
    const params: string[] = []

    if (filter?.search) {
      sql += ' AND (name LIKE ? OR description LIKE ?)'
      const searchPattern = `%${filter.search}%`
      params.push(searchPattern, searchPattern)
    }

    if (filter?.tags && filter.tags.length > 0) {
      // 使用 JSON 包含检查（SQLite JSON1 扩展）
      // 对于每个标签，检查 tags JSON 数组是否包含该标签
      const tagConditions = filter.tags.map(() => `tags LIKE ?`)
      sql += ` AND (${tagConditions.join(' OR ')})`
      filter.tags.forEach((tag) => {
        params.push(`%"${tag}"%`)
      })
    }

    if (filter?.apiId) {
      // 检查 steps 中是否包含特定 apiId
      sql += ' AND steps LIKE ?'
      params.push(`%"apiId":"${filter.apiId}"%`)
    }

    sql += ' ORDER BY updated_at DESC'

    const rows = query<TestCaseRow>(sql, params)
    return rows.map(rowToDefinition)
  },

  /**
   * 更新测试用例
   */
  update(
    id: string,
    updates: Partial<Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>>
  ): boolean {
    const existing = this.getById(id)
    if (!existing) return false

    const updated = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    }

    const result = execute(
      `UPDATE test_cases SET name = ?, description = ?, steps = ?, tags = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.name,
        updated.description,
        JSON.stringify(updated.steps),
        JSON.stringify(updated.tags),
        updated.updatedAt,
        id,
      ]
    )

    return result.changes > 0
  },

  /**
   * 删除测试用例
   */
  delete(id: string): boolean {
    const result = execute('DELETE FROM test_cases WHERE id = ?', [id])
    return result.changes > 0
  },

  /**
   * 根据 API ID 查询相关测试用例
   */
  getByApiId(apiId: string): TestCaseDefinition[] {
    const sql = `SELECT * FROM test_cases WHERE steps LIKE ? ORDER BY updated_at DESC`
    const rows = query<TestCaseRow>(sql, [`%"apiId":"${apiId}"%`])
    return rows.map(rowToDefinition)
  },

  /**
   * 获取所有标签
   */
  getTags(): string[] {
    const rows = query<{ tags: string | null }>('SELECT DISTINCT tags FROM test_cases WHERE tags IS NOT NULL')
    const allTags = new Set<string>()

    for (const row of rows) {
      if (row.tags) {
        try {
          const tags = JSON.parse(row.tags) as string[]
          tags.forEach((tag) => allTags.add(tag))
        } catch {
          // 忽略解析错误
        }
      }
    }

    return Array.from(allTags).sort()
  },

  /**
   * 获取总数
   */
  count(): number {
    const row = get<{ count: number }>('SELECT COUNT(*) as count FROM test_cases')
    return row?.count || 0
  },

  /**
   * 按标签统计
   */
  getTagStats(): { tag: string; count: number }[] {
    const testCases = this.list()
    const tagCounts = new Map<string, number>()

    for (const tc of testCases) {
      for (const tag of tc.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
      }
    }

    return Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
  },
}
