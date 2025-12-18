import { query, execute, get } from '../database'
import type {
  AgentSession,
  AgentMessage,
  ExecutionContext,
  MessageRole,
  MessageType,
  MessageContent,
} from '../../shared/types/agent'

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

function getLanguageSetting(): string {
  const row = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['language'])
  return row?.value || 'zh'
}

function getSessionTitlePrefix(): string {
  const lang = getLanguageSetting()
  return lang === 'en' ? 'Session' : '对话'
}

// 数据库行类型
interface SessionRow {
  id: string
  title: string
  created_at: number
  updated_at: number
}

interface MessageRow {
  id: string
  session_id: string
  role: string
  type: string
  content: string
  created_at: number
}

interface ContextRow {
  session_id: string
  context: string
  updated_at: number
}

export const agentRepository = {
  // ============ 会话管理 ============

  /**
   * 创建新会话
   */
  createSession(title?: string): AgentSession {
    const now = Date.now()
    const lang = getLanguageSetting()
    const prefix = getSessionTitlePrefix()
    const dateStr = new Date(now).toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN')
    const session: AgentSession = {
      id: generateId('session'),
      title: title || `${prefix} ${dateStr}`,
      createdAt: now,
      updatedAt: now,
    }

    execute(
      `INSERT INTO agent_sessions (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`,
      [session.id, session.title, session.createdAt, session.updatedAt]
    )

    // 初始化空上下文
    const initialContext: ExecutionContext = {
      variables: {},
      history: [],
    }
    execute(
      `INSERT INTO agent_contexts (session_id, context, updated_at) VALUES (?, ?, ?)`,
      [session.id, JSON.stringify(initialContext), now]
    )

    return session
  },

  /**
   * 获取单个会话
   */
  getSession(id: string): AgentSession | null {
    const row = get<SessionRow>('SELECT * FROM agent_sessions WHERE id = ?', [id])
    if (!row) return null

    return {
      id: row.id,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  },

  /**
   * 列出所有会话（按更新时间倒序）
   */
  listSessions(): AgentSession[] {
    const rows = query<SessionRow>('SELECT * FROM agent_sessions ORDER BY updated_at DESC')
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
  },

  /**
   * 更新会话
   */
  updateSession(id: string, updates: Partial<Pick<AgentSession, 'title'>>): boolean {
    const now = Date.now()
    const existing = this.getSession(id)
    if (!existing) return false

    const result = execute(
      `UPDATE agent_sessions SET title = ?, updated_at = ? WHERE id = ?`,
      [updates.title ?? existing.title, now, id]
    )
    return result.changes > 0
  },

  /**
   * 删除会话（级联删除消息和上下文）
   */
  deleteSession(id: string): boolean {
    // 先删除相关数据
    execute('DELETE FROM agent_messages WHERE session_id = ?', [id])
    execute('DELETE FROM agent_contexts WHERE session_id = ?', [id])
    // 删除会话
    const result = execute('DELETE FROM agent_sessions WHERE id = ?', [id])
    return result.changes > 0
  },

  // ============ 消息管理 ============

  /**
   * 添加消息
   */
  addMessage(
    sessionId: string,
    role: MessageRole,
    type: MessageType,
    content: MessageContent
  ): AgentMessage {
    const now = Date.now()
    const message: AgentMessage = {
      id: generateId('msg'),
      sessionId,
      role,
      type,
      content,
      createdAt: now,
    }

    execute(
      `INSERT INTO agent_messages (id, session_id, role, type, content, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [message.id, message.sessionId, message.role, message.type, JSON.stringify(message.content), message.createdAt]
    )

    // 更新会话的更新时间
    execute('UPDATE agent_sessions SET updated_at = ? WHERE id = ?', [now, sessionId])

    return message
  },

  /**
   * 获取会话的所有消息
   */
  getMessages(sessionId: string): AgentMessage[] {
    const rows = query<MessageRow>(
      'SELECT * FROM agent_messages WHERE session_id = ? ORDER BY created_at ASC',
      [sessionId]
    )

    return rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      role: row.role as MessageRole,
      type: row.type as MessageType,
      content: JSON.parse(row.content) as MessageContent,
      createdAt: row.created_at,
    }))
  },

  /**
   * 删除会话的所有消息
   */
  deleteMessages(sessionId: string): boolean {
    const result = execute('DELETE FROM agent_messages WHERE session_id = ?', [sessionId])
    return result.changes > 0
  },

  // ============ 上下文管理 ============

  /**
   * 获取会话上下文
   */
  getContext(sessionId: string): ExecutionContext {
    const row = get<ContextRow>('SELECT * FROM agent_contexts WHERE session_id = ?', [sessionId])

    if (!row) {
      return { variables: {}, history: [] }
    }

    return JSON.parse(row.context) as ExecutionContext
  },

  /**
   * 更新会话上下文
   */
  updateContext(sessionId: string, context: ExecutionContext): boolean {
    const now = Date.now()
    const result = execute(
      `INSERT OR REPLACE INTO agent_contexts (session_id, context, updated_at) VALUES (?, ?, ?)`,
      [sessionId, JSON.stringify(context), now]
    )
    return result.changes > 0
  },

  /**
   * 设置上下文变量
   */
  setContextVariable(sessionId: string, name: string, value: unknown): void {
    const context = this.getContext(sessionId)
    context.variables[name] = value
    this.updateContext(sessionId, context)
  },

  /**
   * 添加API调用到历史
   */
  addToHistory(sessionId: string, messageId: string, apiCall?: AgentMessage['content']['apiCall']): void {
    const context = this.getContext(sessionId)
    context.history.push({ messageId, apiCall })

    // 保存最后一个响应
    if (apiCall?.response) {
      context.lastResponse = apiCall.response.body
    }

    this.updateContext(sessionId, context)
  },
}
