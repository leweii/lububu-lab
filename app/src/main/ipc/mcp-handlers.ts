import { ipcMain, shell } from 'electron'
import { apiRepository } from '../repositories/api-repository'
import {
  generateMCPServer,
  loadMCPConfig,
  saveMCPConfig,
  getServerScriptPath,
  type MCPConfig,
} from '../services/mcp'

export function registerMCPHandlers(): void {
  // 获取 MCP 配置
  ipcMain.handle('mcp:getConfig', async () => {
    return loadMCPConfig()
  })

  // 保存 MCP 配置
  ipcMain.handle('mcp:saveConfig', async (_, config: Partial<MCPConfig>) => {
    return saveMCPConfig(config)
  })

  // 生成 MCP Server
  ipcMain.handle('mcp:generate', async (_, config?: Partial<MCPConfig>) => {
    // 获取所有 APIs
    const apis = apiRepository.list()

    if (apis.length === 0) {
      return {
        success: false,
        error: '没有可用的 API，请先导入 API 定义',
      }
    }

    try {
      const result = generateMCPServer(apis, config)
      return {
        success: true,
        ...result,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '生成失败',
      }
    }
  })

  // 获取 Server 脚本路径
  ipcMain.handle('mcp:getServerPath', async () => {
    return getServerScriptPath()
  })

  // 在文件管理器中打开 Server 脚本
  ipcMain.handle('mcp:openServerFolder', async () => {
    const serverPath = getServerScriptPath()
    shell.showItemInFolder(serverPath)
  })
}
