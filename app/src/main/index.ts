import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { initDatabase, getDb } from './database'
import { registerIpcHandlers } from './ipc'
import { registerApiHandlers } from './ipc/api-handlers'
import { registerMCPHandlers } from './ipc/mcp-handlers'
import { registerAgentHandlers } from './ipc/agent-handlers'
import { registerLLMHandlers } from './ipc/llm-handlers'
import { registerTestCaseHandlers } from './ipc/test-case-handlers'

let mainWindow: BrowserWindow | null = null

// Use app.isPackaged for reliable detection - it's true when running from asar/packaged binary
const isDev = !app.isPackaged

function createWindow() {
  const preloadPath = path.join(__dirname, '../../preload/preload/index.js')
  console.log('[Main] __dirname:', __dirname)
  console.log('[Main] Preload path:', preloadPath)
  console.log('[Main] Preload exists:', require('fs').existsSync(preloadPath))

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false,
  })

  // Show window when ready - maximized
  mainWindow.once('ready-to-show', () => {
    mainWindow?.maximize()
    mainWindow?.show()
  })

  // Capture renderer console messages
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Renderer] ${message}`)
  })

  // Capture renderer errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error(`[Renderer] Failed to load: ${errorCode} - ${errorDescription}`)
  })

  // Load content
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    // In production, renderer is at dist/renderer (not dist/main/renderer)
    const htmlPath = path.join(__dirname, '../../renderer/index.html')
    console.log('[Main] Loading HTML from:', htmlPath)
    mainWindow.loadFile(htmlPath)
    // Enable DevTools for debugging
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// Window control handlers
ipcMain.on('window:minimize', () => mainWindow?.minimize())
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})
ipcMain.on('window:close', () => mainWindow?.close())

app.whenReady().then(async () => {
  console.log('[Main] App ready, initializing...')

  // Initialize database
  await initDatabase()
  console.log('[Main] Database initialized')

  // Register IPC handlers
  console.log('[Main] Registering IPC handlers...')
  registerIpcHandlers()
  registerApiHandlers()
  registerMCPHandlers()
  registerAgentHandlers()
  registerLLMHandlers()
  registerTestCaseHandlers()
  console.log('[Main] All IPC handlers registered')

  // Create window
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Cleanup database on quit
app.on('before-quit', () => {
  const db = getDb()
  if (db) {
    // sql.js automatically saves, just close
    db.close()
  }
})
