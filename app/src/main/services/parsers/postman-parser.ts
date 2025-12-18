import type { SkillSkeleton, SkillParameter, HttpMethod } from '../../../shared/types/skill'

interface PostmanCollection {
  info?: {
    name?: string
    schema?: string
  }
  item?: PostmanItem[]
}

interface PostmanItem {
  name?: string
  request?: PostmanRequest
  item?: PostmanItem[] // 嵌套文件夹
}

interface PostmanRequest {
  method?: string
  url?: PostmanUrl | string
  header?: PostmanHeader[]
  body?: PostmanBody
  description?: string
}

interface PostmanUrl {
  raw?: string
  protocol?: string
  host?: string[]
  path?: string[]
  query?: { key: string; value: string; disabled?: boolean }[]
}

interface PostmanHeader {
  key: string
  value: string
  disabled?: boolean
}

interface PostmanBody {
  mode?: 'raw' | 'formdata' | 'urlencoded'
  raw?: string
  formdata?: { key: string; value: string; type?: string }[]
  urlencoded?: { key: string; value: string }[]
}

function parseUrl(url: PostmanUrl | string | undefined): { endpoint: string; queryParams: SkillParameter[] } {
  if (!url) return { endpoint: '/', queryParams: [] }

  if (typeof url === 'string') {
    try {
      const parsed = new URL(url)
      return { endpoint: parsed.pathname, queryParams: [] }
    } catch {
      return { endpoint: url, queryParams: [] }
    }
  }

  const path = url.path?.join('/') || ''
  const endpoint = path.startsWith('/') ? path : `/${path}`

  const queryParams: SkillParameter[] = []
  if (url.query) {
    for (const q of url.query) {
      if (!q.disabled) {
        queryParams.push({
          name: q.key,
          type: 'string',
          required: false,
          description: '',
          in: 'query',
        })
      }
    }
  }

  return { endpoint, queryParams }
}

function parseBody(body: PostmanBody | undefined): SkillParameter[] {
  if (!body) return []

  const params: SkillParameter[] = []

  if (body.mode === 'formdata' && body.formdata) {
    for (const field of body.formdata) {
      params.push({
        name: field.key,
        type: 'string',
        required: false,
        description: '',
        in: 'body',
      })
    }
  } else if (body.mode === 'urlencoded' && body.urlencoded) {
    for (const field of body.urlencoded) {
      params.push({
        name: field.key,
        type: 'string',
        required: false,
        description: '',
        in: 'body',
      })
    }
  } else if (body.mode === 'raw' && body.raw) {
    // 尝试解析JSON body
    try {
      const json = JSON.parse(body.raw)
      if (typeof json === 'object' && json !== null) {
        for (const key of Object.keys(json)) {
          params.push({
            name: key,
            type: typeof json[key] === 'number' ? 'number' : typeof json[key] === 'boolean' ? 'boolean' : 'string',
            required: false,
            description: '',
            in: 'body',
          })
        }
      }
    } catch {
      // 不是有效JSON，忽略
    }
  }

  return params
}

function flattenItems(items: PostmanItem[], category: string | null = null): { item: PostmanItem; category: string | null }[] {
  const result: { item: PostmanItem; category: string | null }[] = []

  for (const item of items) {
    if (item.request) {
      result.push({ item, category })
    }
    if (item.item) {
      // 这是一个文件夹，使用其名称作为分类
      const subCategory = item.name || category
      result.push(...flattenItems(item.item, subCategory))
    }
  }

  return result
}

export function parsePostman(content: string): { skills: SkillSkeleton[]; errors: string[] } {
  const skills: SkillSkeleton[] = []
  const errors: string[] = []

  let collection: PostmanCollection
  try {
    collection = JSON.parse(content)
  } catch {
    errors.push('无法解析JSON内容')
    return { skills, errors }
  }

  // 验证是否是Postman Collection
  if (!collection.info?.schema?.includes('schema.getpostman.com')) {
    errors.push('不是有效的Postman Collection格式')
    return { skills, errors }
  }

  if (!collection.item || collection.item.length === 0) {
    errors.push('Collection中没有请求')
    return { skills, errors }
  }

  const flatItems = flattenItems(collection.item)

  for (const { item, category } of flatItems) {
    const request = item.request
    if (!request) continue

    const method = (request.method || 'GET').toUpperCase() as HttpMethod
    const { endpoint, queryParams } = parseUrl(request.url)
    const bodyParams = parseBody(request.body)

    // 提取header参数
    const headerParams: SkillParameter[] = []
    if (request.header) {
      for (const h of request.header) {
        if (!h.disabled && !['content-type', 'accept', 'authorization'].includes(h.key.toLowerCase())) {
          headerParams.push({
            name: h.key,
            type: 'string',
            required: false,
            description: '',
            in: 'header',
          })
        }
      }
    }

    skills.push({
      name: item.name || `${method} ${endpoint}`,
      description: request.description || '',
      category,
      api: {
        method,
        endpoint,
      },
      parameters: [...queryParams, ...headerParams, ...bodyParams],
      response: {
        successCodes: [200],
        keyFields: [],
      },
    })
  }

  return { skills, errors }
}
