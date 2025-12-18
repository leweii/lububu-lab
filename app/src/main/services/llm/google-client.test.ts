import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GoogleAIClient } from './google-client'

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('GoogleAIClient', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('constructor', () => {
    it('should create client with API key and model', () => {
      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      expect(client).toBeDefined()
    })

    it('should create client with Vertex AI config', () => {
      const client = new GoogleAIClient({
        projectId: 'my-project',
        location: 'us-central1',
        serviceAccountKey: JSON.stringify({ client_email: 'test@test.iam.gserviceaccount.com' }),
        model: 'gemini-1.5-pro',
      })
      expect(client).toBeDefined()
    })
  })

  describe('validate', () => {
    it('should return true for valid API key with successful completion', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Hello!' }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      })

      const client = new GoogleAIClient({
        apiKey: 'AIzaValidApiKey12345678901234567890',
        model: 'gemini-1.5-pro',
      })
      const result = await client.validate()
      expect(result).toBe(true)

      // Verify it makes a POST request to generateContent
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining(':generateContent'),
        expect.objectContaining({ method: 'POST' })
      )
    })

    it('should return false for invalid API key (401)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      })

      const client = new GoogleAIClient({
        apiKey: 'invalid-api-key',
        model: 'gemini-1.5-pro',
      })
      const result = await client.validate()
      expect(result).toBe(false)
    })

    it('should return false when no candidates returned', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ candidates: [] }),
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      const result = await client.validate()
      expect(result).toBe(false)
    })

    it('should return false on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      const result = await client.validate()
      expect(result).toBe(false)
    })
  })

  describe('complete', () => {
    it('should send correct request format', async () => {
      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello, I am Gemini!' }],
              role: 'model',
            },
            finishReason: 'STOP',
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      const result = await client.complete([
        { role: 'user', content: 'Hello!' },
      ])

      expect(result.content).toBe('Hello, I am Gemini!')
      expect(result.finishReason).toBe('stop')
      expect(result.usage).toEqual({
        promptTokens: 10,
        completionTokens: 20,
        totalTokens: 30,
      })

      // Verify fetch was called with correct URL
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('gemini-1.5-pro:generateContent'),
        expect.any(Object)
      )
    })

    it('should handle system messages separately', async () => {
      const mockResponse = {
        candidates: [
          {
            content: {
              parts: [{ text: 'Response' }],
              role: 'model',
            },
            finishReason: 'STOP',
          },
        ],
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      await client.complete([
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Hello!' },
      ])

      // Verify the request body includes systemInstruction
      const callArgs = mockFetch.mock.calls[0]
      const body = JSON.parse(callArgs[1].body)
      expect(body.systemInstruction).toBeDefined()
      expect(body.systemInstruction.parts[0].text).toBe('You are a helpful assistant.')
    })

    it('should throw error on API failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error',
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      await expect(
        client.complete([{ role: 'user', content: 'Hello!' }])
      ).rejects.toThrow('Google AI API error')
    })

    it('should throw error when no candidates returned', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ candidates: [] }),
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      await expect(
        client.complete([{ role: 'user', content: 'Hello!' }])
      ).rejects.toThrow('No response from Google AI')
    })
  })

  describe('getModels', () => {
    it('should return available Gemini models', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          models: [
            { name: 'models/gemini-1.5-pro' },
            { name: 'models/gemini-1.5-flash' },
            { name: 'models/text-bison' }, // non-Gemini model
          ],
        }),
      })

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      const models = await client.getModels()

      expect(models).toEqual(['gemini-1.5-pro', 'gemini-1.5-flash'])
      expect(models).not.toContain('text-bison')
    })

    it('should return empty array on error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      const client = new GoogleAIClient({
        apiKey: 'test-api-key',
        model: 'gemini-1.5-pro',
      })
      const models = await client.getModels()

      expect(models).toEqual([])
    })

    it('should return predefined models for Vertex AI mode', async () => {
      const client = new GoogleAIClient({
        projectId: 'my-project',
        location: 'us-central1',
        serviceAccountKey: JSON.stringify({
          client_email: 'test@test.iam.gserviceaccount.com',
          private_key: 'test-key',
          token_uri: 'https://oauth2.googleapis.com/token',
        }),
        model: 'gemini-1.5-pro',
      })
      const models = await client.getModels()

      expect(models).toContain('gemini-2.5-flash-preview-05-20')
      expect(models).toContain('gemini-1.5-pro-002')
    })
  })
})
