/**
 * MCP Server 脚本生成器
 * 生成可独立运行的 MCP Server 脚本供 Claude Desktop 使用
 */

import fs from 'fs'
import path from 'path'
import { app } from 'electron'
import type { SkillDefinition } from '../../../shared/types/skill'
import { skillsToTools } from './skill-to-tool'

export interface MCPConfig {
  baseUrl: string
  headers: Record<string, string>
  timeout: number
}

const DEFAULT_CONFIG: MCPConfig = {
  baseUrl: 'http://localhost:3000',
  headers: {},
  timeout: 30000,
}

/**
 * 生成 MCP Server 脚本内容
 */
function generateServerScript(skills: SkillDefinition[], config: MCPConfig): string {
  const tools = skillsToTools(skills)

  // 生成 skills 数据（包含原始 API 信息用于调用）
  const skillsData = skills.map((skill) => ({
    id: skill.id,
    name: skill.name,
    toolName: tools.find((t) => t.description.includes(skill.api.endpoint))?.name || '',
    api: skill.api,
    parameters: skill.parameters,
  }))

  // 构建 skill 查找映射
  const skillMap: Record<string, typeof skillsData[0]> = {}
  for (const skill of skillsData) {
    skillMap[skill.toolName] = skill
  }

  return `#!/usr/bin/env node
/**
 * Auto-generated MCP Server
 * Generated at: ${new Date().toISOString()}
 * Skills count: ${skills.length}
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');
const https = require('https');
const http = require('http');

// Configuration
const CONFIG = ${JSON.stringify(config, null, 2)};

// Tool definitions
const TOOLS = ${JSON.stringify(tools, null, 2)};

// Skill data for API calls
const SKILLS = ${JSON.stringify(skillMap, null, 2)};

// HTTP request helper
async function sendRequest(options) {
  return new Promise((resolve, reject) => {
    const url = new URL(options.url);
    const isHttps = url.protocol === 'https:';
    const httpModule = isHttps ? https : http;

    const requestOptions = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: options.method,
      headers: {
        'Content-Type': 'application/json',
        ...CONFIG.headers,
        ...options.headers,
      },
      timeout: CONFIG.timeout,
    };

    const req = httpModule.request(requestOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          statusText: res.statusMessage,
          body,
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

// Build URL with path and query parameters
function buildUrl(baseUrl, endpoint, params, paramDefs) {
  let url = baseUrl.replace(/\\/$/, '') + endpoint;

  // Replace path parameters
  for (const param of paramDefs.filter(p => p.in === 'path')) {
    if (params[param.name] !== undefined) {
      url = url.replace(\`{\${param.name}}\`, encodeURIComponent(params[param.name]));
    }
  }

  // Add query parameters
  const queryParams = paramDefs.filter(p => p.in === 'query');
  const queryParts = [];
  for (const param of queryParams) {
    if (params[param.name] !== undefined) {
      queryParts.push(\`\${encodeURIComponent(param.name)}=\${encodeURIComponent(params[param.name])}\`);
    }
  }
  if (queryParts.length > 0) {
    url += (url.includes('?') ? '&' : '?') + queryParts.join('&');
  }

  return url;
}

// Create MCP server
const server = new Server(
  {
    name: 'jj-ai-testing-agent-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  const skill = SKILLS[name];
  if (!skill) {
    return {
      content: [{ type: 'text', text: \`Unknown tool: \${name}\` }],
      isError: true,
    };
  }

  try {
    // Build request
    const url = buildUrl(CONFIG.baseUrl, skill.api.endpoint, args || {}, skill.parameters);

    // Build headers from parameters
    const headers = { ...skill.api.headers };
    for (const param of skill.parameters.filter(p => p.in === 'header')) {
      if (args && args[param.name] !== undefined) {
        headers[param.name] = args[param.name];
      }
    }

    // Build body for POST/PUT/PATCH
    let body = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(skill.api.method)) {
      const bodyParams = skill.parameters.filter(p => p.in === 'body');
      if (bodyParams.length > 0 && args) {
        const bodyData = {};
        for (const param of bodyParams) {
          if (args[param.name] !== undefined) {
            bodyData[param.name] = args[param.name];
          }
        }
        body = JSON.stringify(bodyData);
      } else if (args && args.body) {
        body = typeof args.body === 'string' ? args.body : JSON.stringify(args.body);
      }
    }

    // Send request
    const response = await sendRequest({
      method: skill.api.method,
      url,
      headers,
      body,
    });

    // Format response
    let responseText;
    try {
      const jsonBody = JSON.parse(response.body);
      responseText = JSON.stringify(jsonBody, null, 2);
    } catch {
      responseText = response.body;
    }

    return {
      content: [{
        type: 'text',
        text: \`Status: \${response.status} \${response.statusText}\\n\\n\${responseText}\`,
      }],
    };
  } catch (error) {
    return {
      content: [{
        type: 'text',
        text: \`Error: \${error.message}\`,
      }],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP Server started');
}

main().catch(console.error);
`
}

/**
 * 生成 Claude Desktop 配置片段
 */
export function generateClaudeConfig(serverPath: string): string {
  const config = {
    mcpServers: {
      'jj-ai-testing-agent': {
        command: 'node',
        args: [serverPath],
      },
    },
  }

  return JSON.stringify(config, null, 2)
}

/**
 * 获取 MCP Server 脚本保存路径
 */
export function getServerScriptPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'mcp-server.js')
}

/**
 * 获取配置文件路径
 */
export function getConfigPath(): string {
  const userDataPath = app.getPath('userData')
  return path.join(userDataPath, 'mcp-config.json')
}

/**
 * 保存 MCP 配置
 */
export function saveMCPConfig(config: Partial<MCPConfig>): MCPConfig {
  const fullConfig = { ...DEFAULT_CONFIG, ...config }
  const configPath = getConfigPath()
  fs.writeFileSync(configPath, JSON.stringify(fullConfig, null, 2))
  return fullConfig
}

/**
 * 加载 MCP 配置
 */
export function loadMCPConfig(): MCPConfig {
  const configPath = getConfigPath()
  try {
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf-8')
      return { ...DEFAULT_CONFIG, ...JSON.parse(content) }
    }
  } catch (error) {
    console.error('Failed to load MCP config:', error)
  }
  return DEFAULT_CONFIG
}

/**
 * 生成并保存 MCP Server 脚本
 */
export function generateMCPServer(skills: SkillDefinition[], config?: Partial<MCPConfig>): {
  serverPath: string
  configSnippet: string
  toolCount: number
} {
  const fullConfig = config ? saveMCPConfig(config) : loadMCPConfig()
  const serverPath = getServerScriptPath()

  // 生成脚本
  const scriptContent = generateServerScript(skills, fullConfig)
  fs.writeFileSync(serverPath, scriptContent)

  // 生成配置片段
  const configSnippet = generateClaudeConfig(serverPath)

  return {
    serverPath,
    configSnippet,
    toolCount: skills.length,
  }
}
