import { describe, it, expect } from 'vitest'
import { parseCurl } from './curl-parser'

describe('parseCurl', () => {
  describe('basic parsing', () => {
    it('should parse a simple GET request', () => {
      const curl = `curl https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.method).toBe('GET')
      expect(result.skills[0].api.endpoint).toBe('/users')
    })

    it('should parse a POST request with -X flag', () => {
      const curl = `curl -X POST https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.method).toBe('POST')
    })

    it('should parse PUT request with --request flag', () => {
      const curl = `curl --request PUT https://api.example.com/users/1`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.method).toBe('PUT')
      expect(result.skills[0].api.endpoint).toBe('/users/1')
    })
  })

  describe('URL with quotes', () => {
    it('should parse URL with single quotes', () => {
      const curl = `curl 'https://api.example.com/users'`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.endpoint).toBe('/users')
    })

    it('should parse URL with double quotes', () => {
      const curl = `curl "https://api.example.com/users"`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.endpoint).toBe('/users')
    })
  })

  describe('headers', () => {
    it('should parse headers with -H flag', () => {
      const curl = `curl -H "Content-Type: application/json" https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.skills[0].api.headers).toEqual({
        'Content-Type': 'application/json',
      })
    })

    it('should parse headers with --header flag', () => {
      const curl = `curl --header "Authorization: Bearer token123" https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.skills[0].api.headers).toEqual({
        Authorization: 'Bearer token123',
      })
    })

    it('should parse multiple headers', () => {
      const curl = `curl -H "Content-Type: application/json" -H "Accept: application/json" https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.skills[0].api.headers).toEqual({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      })
    })
  })

  describe('request body', () => {
    it('should parse JSON body with -d flag', () => {
      const curl = `curl -d '{"name":"test"}' https://api.example.com/users`
      const result = parseCurl(curl)

      expect(result.skills[0].api.method).toBe('POST') // Should default to POST when body present
      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({
          name: 'name',
          in: 'body',
        })
      )
    })

    it('should parse JSON body with --data flag', () => {
      const curl = `curl --data '{"id":1,"value":"test"}' https://api.example.com/items`
      const result = parseCurl(curl)

      expect(result.skills[0].parameters).toHaveLength(2)
      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'id', in: 'body' })
      )
      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'value', in: 'body' })
      )
    })

    it('should parse body with --data-raw flag', () => {
      const curl = `curl --data-raw '{"test":true}' https://api.example.com/test`
      const result = parseCurl(curl)

      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'test', in: 'body' })
      )
    })
  })

  describe('multiline curl commands', () => {
    it('should parse multiline curl with backslash continuation', () => {
      const curl = `curl --location --request PUT 'https://localhost:8096/v2/item/line-build/structure/bulk-get' \\
--header 'Content-Type: application/json' \\
--data '{
    "items": [
        {
            "request_id":"ABC",
            "item_number":"8009320"
        }
    ]
}'`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.method).toBe('PUT')
      expect(result.skills[0].api.endpoint).toBe('/v2/item/line-build/structure/bulk-get')
      expect(result.skills[0].api.headers).toEqual({
        'Content-Type': 'application/json',
      })
      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'items', in: 'body' })
      )
    })

    it('should handle Windows-style line endings', () => {
      const curl =
        "curl --request POST 'https://api.example.com/test' \\\r\n--header 'Accept: application/json'"
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
    })
  })

  describe('query parameters', () => {
    it('should extract query parameters from URL', () => {
      const curl = `curl "https://api.example.com/search?q=test&limit=10"`
      const result = parseCurl(curl)

      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'q', in: 'query' })
      )
      expect(result.skills[0].parameters).toContainEqual(
        expect.objectContaining({ name: 'limit', in: 'query' })
      )
    })
  })

  describe('--location flag', () => {
    it('should handle --location flag without breaking', () => {
      const curl = `curl --location 'https://api.example.com/redirect'`
      const result = parseCurl(curl)

      expect(result.errors).toHaveLength(0)
      expect(result.skills).toHaveLength(1)
      expect(result.skills[0].api.endpoint).toBe('/redirect')
    })
  })

  describe('error handling', () => {
    it('should return error for non-curl command', () => {
      const result = parseCurl('wget https://example.com')

      expect(result.skills).toHaveLength(0)
      expect(result.errors).toContain('未找到有效的cURL命令')
    })

    it('should return error for empty string', () => {
      const result = parseCurl('')

      expect(result.skills).toHaveLength(0)
      expect(result.errors).toContain('未找到有效的cURL命令')
    })

    it('should add warning for curl without URL', () => {
      const result = parseCurl('curl -H "Accept: application/json"')

      expect(result.skills).toHaveLength(0)
      expect(result.warnings.length).toBeGreaterThan(0)
    })
  })

  describe('user reported issue: PUT with JSON body', () => {
    it('should correctly parse the user-reported cURL command', () => {
      const curl = `curl --location --request PUT 'https://localhost:8096/v2/item/line-build/structure/bulk-get' \\
--header 'Content-Type: application/json' \\
--data '{
    "items": [
        {
            "request_id":"ABC",
            "item_number":"8009320"
        }
    ]
}'`
      const result = parseCurl(curl)

      // Should parse without errors
      expect(result.errors).toHaveLength(0)
      // Should produce exactly one API
      expect(result.skills).toHaveLength(1)

      const api = result.skills[0]
      // Method should be PUT
      expect(api.api.method).toBe('PUT')
      // Endpoint should be correct
      expect(api.api.endpoint).toBe('/v2/item/line-build/structure/bulk-get')
      // Headers should contain Content-Type
      expect(api.api.headers).toHaveProperty('Content-Type', 'application/json')
      // Should have parameters from body
      expect(api.parameters.length).toBeGreaterThan(0)
      expect(api.parameters).toContainEqual(expect.objectContaining({ name: 'items', in: 'body' }))
    })
  })
})

describe('parseApiDefinition integration', () => {
  it('should return apis property for curl format', async () => {
    const { parseApiDefinition } = await import('./index')
    const curl = `curl -X GET https://api.example.com/users`

    const result = parseApiDefinition(curl, 'curl')

    expect(result.apis).toBeDefined()
    expect(result.apis).toHaveLength(1)
    expect(result.format).toBe('curl')
  })
})
