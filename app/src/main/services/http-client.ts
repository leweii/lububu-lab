import https from 'https'
import http from 'http'
import { URL } from 'url'

export interface HttpRequestOptions {
  method: string
  url: string
  headers?: Record<string, string>
  body?: string
  timeout?: number
  rejectUnauthorized?: boolean // 是否验证 SSL 证书，默认 false（忽略证书验证）
}

export interface HttpResponse {
  status: number
  statusText: string
  headers: Record<string, string>
  body: string
  duration: number
}

export async function sendRequest(options: HttpRequestOptions): Promise<HttpResponse> {
  const startTime = Date.now()

  return new Promise((resolve, reject) => {
    const url = new URL(options.url)
    const isHttps = url.protocol === 'https:'
    const httpModule = isHttps ? https : http

    // 创建自定义 agent 以支持忽略 SSL 证书验证
    const agent = isHttps
      ? new https.Agent({
          rejectUnauthorized: options.rejectUnauthorized ?? false, // 默认忽略证书验证
        })
      : undefined

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    // Add Content-Length for requests with body
    if (options.body) {
      headers['Content-Length'] = String(Buffer.byteLength(options.body, 'utf8'))
    }

    const requestOptions: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname + url.search,
      method: options.method,
      headers,
      timeout: options.timeout || 30000,
      agent,
    }

    const req = httpModule.request(requestOptions, (res) => {
      let body = ''

      res.on('data', (chunk) => {
        body += chunk
      })

      res.on('end', () => {
        const duration = Date.now() - startTime
        const headers: Record<string, string> = {}

        for (const [key, value] of Object.entries(res.headers)) {
          if (typeof value === 'string') {
            headers[key] = value
          } else if (Array.isArray(value)) {
            headers[key] = value.join(', ')
          }
        }

        resolve({
          status: res.statusCode || 0,
          statusText: res.statusMessage || '',
          headers,
          body,
          duration,
        })
      })
    })

    req.on('error', (error) => {
      reject(error)
    })

    req.on('timeout', () => {
      req.destroy()
      reject(new Error('请求超时'))
    })

    if (options.body) {
      req.write(options.body)
    }

    req.end()
  })
}
