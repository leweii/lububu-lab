import { query, execute, get } from '../database'
import type { ExecutionResult, StepResult, PaginatedResult, ExecutionFilter } from '../../shared/types'

function generateId(): string {
  return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 数据库行类型
interface ExecutionRow {
  id: string
  test_case_id: string
  environment: string
  status: 'pending' | 'running' | 'passed' | 'failed'
  result: string | null // JSON string containing steps and other details
  started_at: number
  finished_at: number | null
}

// 完整的执行结果存储结构
interface StoredResult {
  testCaseName: string
  steps: StepResult[]
  duration: number
}

// 将数据库行转换为业务对象
function rowToResult(row: ExecutionRow): ExecutionResult {
  const storedResult: StoredResult = row.result
    ? JSON.parse(row.result)
    : { testCaseName: '', steps: [], duration: 0 }

  return {
    id: row.id,
    testCaseId: row.test_case_id,
    testCaseName: storedResult.testCaseName,
    environment: row.environment,
    status: row.status,
    steps: storedResult.steps,
    duration: storedResult.duration,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
  }
}

export const executionRepository = {
  /**
   * 创建执行记录
   */
  create(execution: {
    testCaseId: string
    testCaseName: string
    environment: string
  }): ExecutionResult {
    const now = Date.now()
    const id = generateId()

    const storedResult: StoredResult = {
      testCaseName: execution.testCaseName,
      steps: [],
      duration: 0,
    }

    execute(
      `INSERT INTO executions (id, test_case_id, environment, status, result, started_at, finished_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        execution.testCaseId,
        execution.environment,
        'pending',
        JSON.stringify(storedResult),
        now,
        null,
      ]
    )

    return {
      id,
      testCaseId: execution.testCaseId,
      testCaseName: execution.testCaseName,
      environment: execution.environment,
      status: 'pending',
      steps: [],
      duration: 0,
      startedAt: now,
      finishedAt: null,
    }
  },

  /**
   * 更新执行状态
   */
  updateStatus(
    id: string,
    status: 'pending' | 'running' | 'passed' | 'failed'
  ): boolean {
    const result = execute(
      `UPDATE executions SET status = ? WHERE id = ?`,
      [status, id]
    )
    return result.changes > 0
  },

  /**
   * 更新执行结果（完成时调用）
   */
  updateResult(
    id: string,
    result: {
      status: 'passed' | 'failed'
      steps: StepResult[]
      duration: number
    }
  ): boolean {
    const existing = this.getById(id)
    if (!existing) return false

    const storedResult: StoredResult = {
      testCaseName: existing.testCaseName,
      steps: result.steps,
      duration: result.duration,
    }

    const dbResult = execute(
      `UPDATE executions SET status = ?, result = ?, finished_at = ? WHERE id = ?`,
      [result.status, JSON.stringify(storedResult), Date.now(), id]
    )

    return dbResult.changes > 0
  },

  /**
   * 添加步骤结果（逐步更新）
   */
  addStepResult(id: string, stepResult: StepResult): boolean {
    const existing = this.getById(id)
    if (!existing) return false

    const updatedSteps = [...existing.steps, stepResult]
    const storedResult: StoredResult = {
      testCaseName: existing.testCaseName,
      steps: updatedSteps,
      duration: existing.duration,
    }

    const result = execute(
      `UPDATE executions SET result = ? WHERE id = ?`,
      [JSON.stringify(storedResult), id]
    )

    return result.changes > 0
  },

  /**
   * 根据ID获取执行记录
   */
  getById(id: string): ExecutionResult | null {
    const row = get<ExecutionRow>('SELECT * FROM executions WHERE id = ?', [id])
    if (!row) return null
    return rowToResult(row)
  },

  /**
   * 获取测试用例的执行历史
   */
  listByTestCase(testCaseId: string, limit = 20): ExecutionResult[] {
    const rows = query<ExecutionRow>(
      `SELECT * FROM executions WHERE test_case_id = ? ORDER BY started_at DESC LIMIT ?`,
      [testCaseId, limit]
    )
    return rows.map(rowToResult)
  },

  /**
   * 获取最近的执行记录
   */
  listRecent(limit = 50): ExecutionResult[] {
    const rows = query<ExecutionRow>(
      `SELECT * FROM executions ORDER BY started_at DESC LIMIT ?`,
      [limit]
    )
    return rows.map(rowToResult)
  },

  /**
   * 按条件筛选执行记录
   */
  listByFilter(filter: {
    status?: ('pending' | 'running' | 'passed' | 'failed')[]
    startDate?: number
    endDate?: number
    search?: string
    limit?: number
  }): ExecutionResult[] {
    const conditions: string[] = []
    const params: unknown[] = []

    // Status filter (multiple selection)
    if (filter.status && filter.status.length > 0) {
      const placeholders = filter.status.map(() => '?').join(', ')
      conditions.push(`status IN (${placeholders})`)
      params.push(...filter.status)
    }

    // Date range filter
    if (filter.startDate) {
      conditions.push('started_at >= ?')
      params.push(filter.startDate)
    }
    if (filter.endDate) {
      conditions.push('started_at <= ?')
      params.push(filter.endDate)
    }

    // Search filter (search in result JSON for testCaseName)
    if (filter.search) {
      conditions.push("result LIKE ?")
      params.push(`%${filter.search}%`)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const limitClause = filter.limit ? `LIMIT ${filter.limit}` : 'LIMIT 100'

    const rows = query<ExecutionRow>(
      `SELECT * FROM executions ${whereClause} ORDER BY started_at DESC ${limitClause}`,
      params as (string | number | null)[]
    )
    return rows.map(rowToResult)
  },

  /**
   * 分页获取执行记录
   */
  listPaginated(filter: ExecutionFilter): PaginatedResult<ExecutionResult> {
    const page = filter.page ?? 1
    const pageSize = filter.pageSize ?? 20
    const offset = (page - 1) * pageSize

    const conditions: string[] = []
    const params: unknown[] = []

    // Status filter (multiple selection)
    if (filter.status && filter.status.length > 0) {
      const placeholders = filter.status.map(() => '?').join(', ')
      conditions.push(`status IN (${placeholders})`)
      params.push(...filter.status)
    }

    // Date range filter
    if (filter.startDate) {
      conditions.push('started_at >= ?')
      params.push(filter.startDate)
    }
    if (filter.endDate) {
      conditions.push('started_at <= ?')
      params.push(filter.endDate)
    }

    // Search filter (search in result JSON for testCaseName)
    if (filter.search) {
      conditions.push("result LIKE ?")
      params.push(`%${filter.search}%`)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    // Get total count
    const countRow = get<{ count: number }>(
      `SELECT COUNT(*) as count FROM executions ${whereClause}`,
      params as (string | number | null)[]
    )
    const total = countRow?.count ?? 0

    // Get paginated data
    const rows = query<ExecutionRow>(
      `SELECT * FROM executions ${whereClause} ORDER BY started_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset] as (string | number | null)[]
    )

    return {
      data: rows.map(rowToResult),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  },

  /**
   * 获取测试用例的最新执行结果
   */
  getLatestByTestCase(testCaseId: string): ExecutionResult | null {
    const row = get<ExecutionRow>(
      `SELECT * FROM executions WHERE test_case_id = ? ORDER BY started_at DESC LIMIT 1`,
      [testCaseId]
    )
    if (!row) return null
    return rowToResult(row)
  },

  /**
   * 删除执行记录
   */
  delete(id: string): boolean {
    const result = execute('DELETE FROM executions WHERE id = ?', [id])
    return result.changes > 0
  },

  /**
   * 删除测试用例的所有执行记录
   */
  deleteByTestCase(testCaseId: string): number {
    const result = execute('DELETE FROM executions WHERE test_case_id = ?', [testCaseId])
    return result.changes
  },

  /**
   * 获取执行统计
   */
  getStats(): {
    total: number
    passed: number
    failed: number
    running: number
    pending: number
  } {
    const rows = query<{ status: string; count: number }>(
      `SELECT status, COUNT(*) as count FROM executions GROUP BY status`
    )

    const stats = {
      total: 0,
      passed: 0,
      failed: 0,
      running: 0,
      pending: 0,
    }

    for (const row of rows) {
      stats.total += row.count
      if (row.status === 'passed') stats.passed = row.count
      else if (row.status === 'failed') stats.failed = row.count
      else if (row.status === 'running') stats.running = row.count
      else if (row.status === 'pending') stats.pending = row.count
    }

    return stats
  },

  /**
   * 清理旧的执行记录（保留最近N天）
   */
  cleanupOld(daysToKeep = 30): number {
    const cutoff = Date.now() - daysToKeep * 24 * 60 * 60 * 1000
    const result = execute(
      'DELETE FROM executions WHERE started_at < ?',
      [cutoff]
    )
    return result.changes
  },

  /**
   * 删除所有执行记录
   */
  deleteAll(): number {
    const result = execute('DELETE FROM executions')
    return result.changes
  },
}
