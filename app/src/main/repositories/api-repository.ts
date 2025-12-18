import { query, execute, get } from '../database'
import type { ApiDefinition, ApiSkeleton, ApiFilter, CategoryStats } from '../../shared/types/api'

function generateId(): string {
  return `api_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export const apiRepository = {
  /**
   * Create a single API
   */
  create(skeleton: ApiSkeleton): ApiDefinition {
    const now = Date.now()
    const api: ApiDefinition = {
      ...skeleton,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    }

    execute(
      `INSERT INTO apis (id, name, description, category, definition, examples, schemas, schema_names, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        api.id,
        api.name,
        api.description,
        api.category,
        JSON.stringify({
          api: api.api,
          parameters: api.parameters,
          response: api.response,
        }),
        api.examples ? JSON.stringify(api.examples) : null,
        api.schemas ? JSON.stringify(api.schemas) : null,
        api.schemaNames ? JSON.stringify(api.schemaNames) : null,
        api.createdAt,
        api.updatedAt,
      ]
    )

    return api
  },

  /**
   * Batch create APIs
   */
  createMany(skeletons: ApiSkeleton[]): number {
    const now = Date.now()
    let count = 0

    for (const skeleton of skeletons) {
      const id = generateId()
      execute(
        `INSERT INTO apis (id, name, description, category, definition, examples, schemas, schema_names, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          skeleton.examples ? JSON.stringify(skeleton.examples) : null,
          skeleton.schemas ? JSON.stringify(skeleton.schemas) : null,
          skeleton.schemaNames ? JSON.stringify(skeleton.schemaNames) : null,
          now,
          now,
        ]
      )
      count++
    }

    return count
  },

  /**
   * Get API by ID
   */
  getById(id: string): ApiDefinition | null {
    const row = get<{
      id: string
      name: string
      description: string | null
      category: string | null
      definition: string
      examples: string | null
      schemas: string | null
      schema_names: string | null
      created_at: number
      updated_at: number
    }>('SELECT * FROM apis WHERE id = ?', [id])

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
      examples: row.examples ? JSON.parse(row.examples) : undefined,
      schemas: row.schemas ? JSON.parse(row.schemas) : undefined,
      schemaNames: row.schema_names ? JSON.parse(row.schema_names) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  },

  /**
   * List all APIs (with optional filter)
   */
  list(filter?: ApiFilter): ApiDefinition[] {
    let sql = 'SELECT * FROM apis WHERE 1=1'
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
      examples: string | null
      schemas: string | null
      schema_names: string | null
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
        examples: row.examples ? JSON.parse(row.examples) : undefined,
        schemas: row.schemas ? JSON.parse(row.schemas) : undefined,
        schemaNames: row.schema_names ? JSON.parse(row.schema_names) : undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    })
  },

  /**
   * Update API
   */
  update(id: string, updates: Partial<Omit<ApiDefinition, 'id' | 'createdAt' | 'updatedAt'>>): boolean {
    const existing = this.getById(id)
    if (!existing) return false

    const updated: ApiDefinition = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    }

    const result = execute(
      `UPDATE apis SET name = ?, description = ?, category = ?, definition = ?, examples = ?, schemas = ?, schema_names = ?, updated_at = ?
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
        updated.examples ? JSON.stringify(updated.examples) : null,
        updated.schemas ? JSON.stringify(updated.schemas) : null,
        updated.schemaNames ? JSON.stringify(updated.schemaNames) : null,
        updated.updatedAt,
        id,
      ]
    )

    return result.changes > 0
  },

  /**
   * Delete API
   */
  delete(id: string): boolean {
    const result = execute('DELETE FROM apis WHERE id = ?', [id])
    return result.changes > 0
  },

  /**
   * Get category statistics
   */
  getCategoryStats(): CategoryStats[] {
    const rows = query<{ category: string | null; count: number }>(
      `SELECT category, COUNT(*) as count FROM apis GROUP BY category ORDER BY count DESC`
    )
    return rows.map((row) => ({
      category: row.category,
      count: Number(row.count),
    }))
  },

  /**
   * Get all categories
   */
  getCategories(): string[] {
    const rows = query<{ category: string }>(
      'SELECT DISTINCT category FROM apis WHERE category IS NOT NULL ORDER BY category'
    )
    return rows.map((row) => row.category)
  },

  /**
   * Get total count
   */
  count(): number {
    const row = get<{ count: number }>('SELECT COUNT(*) as count FROM apis')
    return row?.count || 0
  },
}

// Legacy alias for backward compatibility
export const skillRepository = apiRepository
