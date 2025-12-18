import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import { apiRepository } from '../repositories/api-repository'
import { parseApiDefinition, detectFormat, getFormatName } from '../services/parsers'
import { sendRequest } from '../services/http-client'
import type { ApiFilter, ApiSkeleton, ApiDefinition } from '../../shared/types/api'

export function registerSkillHandlers(): void {
  // 列出所有APIs (legacy skill: handlers for backward compatibility)
  ipcMain.handle('skill:list', async (_, filter?: ApiFilter) => {
    return apiRepository.list(filter)
  })

  // 获取单个API
  ipcMain.handle('skill:get', async (_, id: string) => {
    return apiRepository.getById(id)
  })

  // 创建API
  ipcMain.handle('skill:create', async (_, skeleton: ApiSkeleton) => {
    return apiRepository.create(skeleton)
  })

  // 批量创建APIs
  ipcMain.handle('skill:createMany', async (_, skeletons: ApiSkeleton[]) => {
    return apiRepository.createMany(skeletons)
  })

  // 更新API
  ipcMain.handle('skill:update', async (_, id: string, updates: Partial<ApiDefinition>) => {
    return apiRepository.update(id, updates)
  })

  // 删除API
  ipcMain.handle('skill:delete', async (_, id: string) => {
    return apiRepository.delete(id)
  })

  // 获取分类统计
  ipcMain.handle('skill:getCategoryStats', async () => {
    return apiRepository.getCategoryStats()
  })

  // 获取所有分类
  ipcMain.handle('skill:getCategories', async () => {
    return apiRepository.getCategories()
  })

  // 获取总数
  ipcMain.handle('skill:count', async () => {
    return apiRepository.count()
  })

  // 打开文件选择对话框并解析
  ipcMain.handle('skill:importFile', async () => {
    const result = await dialog.showOpenDialog({
      title: '选择API定义文件',
      filters: [
        { name: 'API定义文件', extensions: ['json', 'yaml', 'yml'] },
        { name: 'JSON文件', extensions: ['json'] },
        { name: 'YAML文件', extensions: ['yaml', 'yml'] },
        { name: '所有文件', extensions: ['*'] },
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

  // 解析cURL命令
  ipcMain.handle('skill:parseCurl', async (_, curlCommand: string) => {
    return parseApiDefinition(curlCommand, 'curl')
  })

  // 解析文本内容（自动检测格式）
  ipcMain.handle('skill:parseContent', async (_, content: string) => {
    const format = detectFormat(content)
    const parseResult = parseApiDefinition(content, format)
    return {
      formatName: getFormatName(format),
      ...parseResult,
    }
  })

  // 测试Skill连通性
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
          error: error instanceof Error ? error.message : '请求失败',
        }
      }
    }
  )
}
