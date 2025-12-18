import initSqlJs, { Database as SqlJsDatabase, SqlValue } from 'sql.js'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'
import { runMigrations } from './migrations'

let db: SqlJsDatabase | null = null
let dbPath: string = ''

export function getDb(): SqlJsDatabase | null {
  return db
}

export async function initDatabase(): Promise<void> {
  const userDataPath = app.getPath('userData')
  dbPath = path.join(userDataPath, 'jj-ai-testing-agent.db')

  // Ensure directory exists
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true })
  }

  // Initialize SQL.js
  const SQL = await initSqlJs()

  // Load existing database or create new one
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  // Run migrations
  runMigrations(db)

  // Save after migrations
  saveDatabase()

  console.log(`Database initialized at: ${dbPath}`)
}

export function saveDatabase(): void {
  if (db && dbPath) {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(dbPath, buffer)
  }
}

export function query<T = unknown>(sql: string, params: SqlValue[] = []): T[] {
  if (!db) throw new Error('Database not initialized')
  const stmt = db.prepare(sql)
  if (params.length > 0) {
    stmt.bind(params)
  }

  const results: T[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject()
    results.push(row as T)
  }
  stmt.free()
  return results
}

export function execute(sql: string, params: SqlValue[] = []): { changes: number; lastInsertRowid: number } {
  if (!db) throw new Error('Database not initialized')

  if (params.length > 0) {
    db.run(sql, params)
  } else {
    db.run(sql)
  }

  // Get changes and last insert rowid
  const changesResult = db.exec('SELECT changes() as changes, last_insert_rowid() as lastId')
  const changes = changesResult[0]?.values[0]?.[0] as number ?? 0
  const lastInsertRowid = changesResult[0]?.values[0]?.[1] as number ?? 0

  // Auto-save after writes
  saveDatabase()

  return { changes, lastInsertRowid }
}

export function get<T = unknown>(sql: string, params: SqlValue[] = []): T | undefined {
  const results = query<T>(sql, params)
  return results[0]
}
