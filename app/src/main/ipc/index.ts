import { ipcMain, app } from 'electron'
import type { SqlValue } from 'sql.js'
import { query, execute, get } from '../database'

export function registerIpcHandlers(): void {
  // Database handlers
  ipcMain.handle('db:query', async (_, sql: string, params?: SqlValue[]) => {
    return query(sql, params)
  })

  ipcMain.handle('db:execute', async (_, sql: string, params?: SqlValue[]) => {
    return execute(sql, params)
  })

  ipcMain.handle('db:get', async (_, sql: string, params?: SqlValue[]) => {
    return get(sql, params)
  })

  // Settings handlers
  ipcMain.handle('settings:get', async (_, key: string) => {
    const row = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key])
    if (row) {
      try {
        return JSON.parse(row.value)
      } catch {
        return row.value
      }
    }
    return null
  })

  ipcMain.handle('settings:set', async (_, key: string, value: unknown) => {
    const jsonValue = JSON.stringify(value)
    execute(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, jsonValue, Date.now()]
    )
  })

  // App handlers
  ipcMain.handle('app:getVersion', () => {
    return app.getVersion()
  })

  ipcMain.handle('app:getPath', (_, name: 'home' | 'appData' | 'userData' | 'documents') => {
    return app.getPath(name)
  })
}
