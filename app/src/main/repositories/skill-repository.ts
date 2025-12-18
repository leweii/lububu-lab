import { query, execute, get } from '../database'
import type { SkillDefinition, SkillSkeleton, SkillFilter, CategoryStats } from '../../shared/types/skill'

function generateId(): string {
  return `skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export const skillRepository = {
  /**
   * 创建单个Skill
   */
  create(skeleton: SkillSkeleton): SkillDefinition {
    const now = Date.now()
    const skill: SkillDefinition = {
      ...skeleton,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    }

    execute(
      `INSERT INTO skills (id, name, description, category, definition, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        skill.id,
        skill.name,
        skill.description,
        skill.category,
        JSON.stringify({
          api: skill.api,
          parameters: skill.parameters,
          response: skill.response,
        }),
        skill.createdAt,
        skill.updatedAt,
      ]
    )

    return skill
  },

  /**
   * 批量创建Skills
   */
  createMany(skeletons: SkillSkeleton[]): number {
    const now = Date.now()
    let count = 0

    for (const skeleton of skeletons) {
      const id = generateId()
      execute(
        `INSERT INTO skills (id, name, description, category, definition, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          skeleton.name,
          skeleton.description,
          skeleton.category,
          JSON.stringify({
            api: skeleton.api,
            parameters: skeleton.parameters,
            response: skeleton.response,
          }),
          now,
          now,
        ]
      )
      count++
    }

    return count
  },

  /**
   * 根据ID获取Skill
   */
  getById(id: string): SkillDefinition | null {
    const row = get<{
      id: string
      name: string
      description: string | null
      category: string | null
      definition: string
      created_at: number
      updated_at: number
    }>('SELECT * FROM skills WHERE id = ?', [id])

    if (!row) return null

    const def = JSON.parse(row.definition)
    return {
      id: row.id,
      name: row.name,
      description: row.description || '',
      category: row.category,
      api: def.api,
      parameters: def.parameters || [],
      response: def.response || { successCodes: [], keyFields: [] },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  },

  /**
   * 列出所有Skills（支持筛选）
   */
  list(filter?: SkillFilter): SkillDefinition[] {
    let sql = 'SELECT * FROM skills WHERE 1=1'
    const params: (string | null)[] = []

    if (filter?.category !== undefined) {
      if (filter.category === null) {
        sql += ' AND category IS NULL'
      } else {
        sql += ' AND category = ?'
        params.push(filter.category)
      }
    }

    if (filter?.search) {
      sql += ' AND (name LIKE ? OR description LIKE ?)'
      const searchPattern = `%${filter.search}%`
      params.push(searchPattern, searchPattern)
    }

    sql += ' ORDER BY updated_at DESC'

    const rows = query<{
      id: string
      name: string
      description: string | null
      category: string | null
      definition: string
      created_at: number
      updated_at: number
    }>(sql, params)

    return rows.map((row) => {
      const def = JSON.parse(row.definition)
      return {
        id: row.id,
        name: row.name,
        description: row.description || '',
        category: row.category,
        api: def.api,
        parameters: def.parameters || [],
        response: def.response || { successCodes: [], keyFields: [] },
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    })
  },

  /**
   * 更新Skill
   */
  update(id: string, updates: Partial<Omit<SkillDefinition, 'id' | 'createdAt' | 'updatedAt'>>): boolean {
    const existing = this.getById(id)
    if (!existing) return false

    const updated: SkillDefinition = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    }

    const result = execute(
      `UPDATE skills SET name = ?, description = ?, category = ?, definition = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.name,
        updated.description,
        updated.category,
        JSON.stringify({
          api: updated.api,
          parameters: updated.parameters,
          response: updated.response,
        }),
        updated.updatedAt,
        id,
      ]
    )

    return result.changes > 0
  },

  /**
   * 删除Skill
   */
  delete(id: string): boolean {
    const result = execute('DELETE FROM skills WHERE id = ?', [id])
    return result.changes > 0
  },

  /**
   * 获取分类统计
   */
  getCategoryStats(): CategoryStats[] {
    const rows = query<{ category: string | null; count: number }>(
      `SELECT category, COUNT(*) as count FROM skills GROUP BY category ORDER BY count DESC`
    )
    return rows.map((row) => ({
      category: row.category,
      count: Number(row.count),
    }))
  },

  /**
   * 获取所有分类
   */
  getCategories(): string[] {
    const rows = query<{ category: string }>(
      'SELECT DISTINCT category FROM skills WHERE category IS NOT NULL ORDER BY category'
    )
    return rows.map((row) => row.category)
  },

  /**
   * 获取总数
   */
  count(): number {
    const row = get<{ count: number }>('SELECT COUNT(*) as count FROM skills')
    return row?.count || 0
  },
}
