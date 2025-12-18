import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import { apiRepository } from '../repositories/api-repository'
import { parseApiDefinition, detectFormat, getFormatName } from '../services/parsers'
import { sendRequest } from '../services/http-client'
import type { ApiFilter, ApiSkeleton, ApiDefinition } from '../../shared/types/api'

export function registerApiHandlers(): void {
  // List all APIs
  ipcMain.handle('api:list', async (_, filter?: ApiFilter) => {
    return apiRepository.list(filter)
  })

  // Get single API
  ipcMain.handle('api:get', async (_, id: string) => {
    return apiRepository.getById(id)
  })

  // Create API
  ipcMain.handle('api:create', async (_, skeleton: ApiSkeleton) => {
    return apiRepository.create(skeleton)
  })

  // Batch create APIs
  ipcMain.handle('api:createMany', async (_, skeletons: ApiSkeleton[]) => {
    return apiRepository.createMany(skeletons)
  })

  // Update API
  ipcMain.handle('api:update', async (_, id: string, updates: Partial<ApiDefinition>) => {
    return apiRepository.update(id, updates)
  })

  // Delete API
  ipcMain.handle('api:delete', async (_, id: string) => {
    return apiRepository.delete(id)
  })

  // Get category statistics
  ipcMain.handle('api:getCategoryStats', async () => {
    return apiRepository.getCategoryStats()
  })

  // Get all categories
  ipcMain.handle('api:getCategories', async () => {
    return apiRepository.getCategories()
  })

  // Get total count
  ipcMain.handle('api:count', async () => {
    return apiRepository.count()
  })

  // Open file dialog and parse
  ipcMain.handle('api:importFile', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select API Definition File',
      filters: [
        { name: 'API Definition Files', extensions: ['json', 'yaml', 'yml'] },
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'YAML Files', extensions: ['yaml', 'yml'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile'],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true }
    }

    const filePath = result.filePaths[0]
    const content = fs.readFileSync(filePath, 'utf-8')
    const format = detectFormat(content)
    const parseResult = parseApiDefinition(content, format)

    return {
      canceled: false,
      filePath,
      formatName: getFormatName(format),
      ...parseResult,
    }
  })

  // Parse cURL command
  ipcMain.handle('api:parseCurl', async (_, curlCommand: string) => {
    return parseApiDefinition(curlCommand, 'curl')
  })

  // Parse text content (auto-detect format)
  ipcMain.handle('api:parseContent', async (_, content: string) => {
    const format = detectFormat(content)
    const parseResult = parseApiDefinition(content, format)
    return {
      formatName: getFormatName(format),
      ...parseResult,
    }
  })

  // Test API connectivity
  ipcMain.handle(
    'api:test',
    async (
      _,
      options: {
        baseUrl: string
        method: string
        endpoint: string
        headers?: Record<string, string>
        body?: string
      }
    ) => {
      try {
        const url = options.baseUrl.replace(/\/$/, '') + options.endpoint
        const response = await sendRequest({
          method: options.method,
          url,
          headers: options.headers,
          body: options.body,
          timeout: 30000,
        })
        return { success: true, response }
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Request failed',
        }
      }
    }
  )

  // ============================================
  // Legacy aliases for backward compatibility
  // These forward 'skill:*' calls to the new handlers
  // ============================================
  ipcMain.handle('skill:list', async (_, filter?: ApiFilter) => {
    return apiRepository.list(filter)
  })
  ipcMain.handle('skill:get', async (_, id: string) => {
    return apiRepository.getById(id)
  })
  ipcMain.handle('skill:create', async (_, skeleton: ApiSkeleton) => {
    return apiRepository.create(skeleton)
  })
  ipcMain.handle('skill:createMany', async (_, skeletons: ApiSkeleton[]) => {
    return apiRepository.createMany(skeletons)
  })
  ipcMain.handle('skill:update', async (_, id: string, updates: Partial<ApiDefinition>) => {
    return apiRepository.update(id, updates)
  })
  ipcMain.handle('skill:delete', async (_, id: string) => {
    return apiRepository.delete(id)
  })
  ipcMain.handle('skill:getCategoryStats', async () => {
    return apiRepository.getCategoryStats()
  })
  ipcMain.handle('skill:getCategories', async () => {
    return apiRepository.getCategories()
  })
  ipcMain.handle('skill:count', async () => {
    return apiRepository.count()
  })
  ipcMain.handle('skill:importFile', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select API Definition File',
      filters: [
        { name: 'API Definition Files', extensions: ['json', 'yaml', 'yml'] },
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'YAML Files', extensions: ['yaml', 'yml'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile'],
    })

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true }
    }

    const filePath = result.filePaths[0]
    const content = fs.readFileSync(filePath, 'utf-8')
    const format = detectFormat(content)
    const parseResult = parseApiDefinition(content, format)

    return {
      canceled: false,
      filePath,
      formatName: getFormatName(format),
      ...parseResult,
    }
  })
  ipcMain.handle('skill:parseCurl', async (_, curlCommand: string) => {
    return parseApiDefinition(curlCommand, 'curl')
  })
  ipcMain.handle('skill:parseContent', async (_, content: string) => {
    const format = detectFormat(content)
    const parseResult = parseApiDefinition(content, format)
    return {
      formatName: getFormatName(format),
      ...parseResult,
    }
  })
  ipcMain.handle(
    'skill:test',
    async (
      _,
      options: {
        baseUrl: string
        method: string
        endpoint: string
        headers?: Record<string, string>
        body?: string
      }
    ) => {
      try {
        const url = options.baseUrl.replace(/\/$/, '') + options.endpoint
        const response = await sendRequest({
          method: options.method,
          url,
          headers: options.headers,
          body: options.body,
          timeout: 30000,
        })
        return { success: true, response }
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Request failed',
        }
      }
    }
  )
}

// Legacy export alias
export const registerSkillHandlers = registerApiHandlers
