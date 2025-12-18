// Re-export window.api with type safety
// This module provides a consistent way to access IPC API from renderer

export const db = {
  query: <T = unknown>(sql: string, params?: unknown[]) => window.api.db.query<T>(sql, params),
  execute: (sql: string, params?: unknown[]) => window.api.db.execute(sql, params),
  get: <T = unknown>(sql: string, params?: unknown[]) => window.api.db.get<T>(sql, params),
}

export const settings = {
  get: <T = unknown>(key: string) => window.api.settings.get<T>(key),
  set: (key: string, value: unknown) => window.api.settings.set(key, value),
}

export const app = {
  getVersion: () => window.api.app.getVersion(),
  getPath: (name: 'home' | 'appData' | 'userData' | 'documents') => window.api.app.getPath(name),
}

export const windowControls = {
  minimize: () => window.api.window.minimize(),
  maximize: () => window.api.window.maximize(),
  close: () => window.api.window.close(),
}
