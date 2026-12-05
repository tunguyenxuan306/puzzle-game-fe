import { describe, expect, it, vi } from 'vitest'
import { ApiError, buildApiUrl, createApiClient, normalizeApiBaseUrl } from './client'
import { createPuzzleApi } from './puzzleApi'

const apiBaseUrl = 'https://puzzle-game-be.onrender.com/api/v1'
const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
})

describe('API client configuration', () => {
  it('requires an absolute HTTPS API URL ending in /api/v1', () => {
    expect(normalizeApiBaseUrl(apiBaseUrl)).toBe(apiBaseUrl)
    expect(normalizeApiBaseUrl('https://puzzle-game-be.onrender.com/api/v1/')).toBe(apiBaseUrl)
    expect(normalizeApiBaseUrl('http://localhost:4000/api/v1')).toBe('http://localhost:4000/api/v1')
    expect(() => normalizeApiBaseUrl(undefined)).toThrow('VITE_API_URL is required')
    expect(() => normalizeApiBaseUrl('https://api.example.com')).toThrow('must end with /api/v1')
    expect(() => normalizeApiBaseUrl('http://api.example.com/api/v1')).toThrow('must use HTTPS')
  })

  it('constructs relative endpoint URLs without duplicating /api/v1', () => {
    expect(buildApiUrl(apiBaseUrl, '/images')).toBe(`${apiBaseUrl}/images`)
    expect(() => buildApiUrl(apiBaseUrl, '/api/v1/images')).toThrow('relative to the configured')
  })
})

describe('API client requests', () => {
  it('sends JSON and bearer headers while omitting credentials by default', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ok: true }))
    const client = createApiClient(() => apiBaseUrl, fetcher)

    await client.request('/levels', { accessToken: 'access-token' })

    expect(fetcher).toHaveBeenCalledOnce()
    const [url, options] = fetcher.mock.calls[0]!
    expect(url).toBe(`${apiBaseUrl}/levels`)
    expect(new Headers(options?.headers).get('Accept')).toBe('application/json')
    expect(new Headers(options?.headers).get('Authorization')).toBe('Bearer access-token')
    expect(options?.credentials).toBe('omit')
  })

  it('supports credentialed auth requests and JSON request bodies', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ accessToken: 'token' }))
    const client = createApiClient(() => apiBaseUrl, fetcher)

    await client.request('/auth/login', {
      method: 'POST',
      body: { email: 'player@example.com', password: 'a-password' },
      credentials: 'include',
    })

    const [, options] = fetcher.mock.calls[0]!
    expect(options?.credentials).toBe('include')
    expect(new Headers(options?.headers).get('Content-Type')).toBe('application/json')
    expect(options?.body).toBe(JSON.stringify({ email: 'player@example.com', password: 'a-password' }))
  })

  it('parses JSON success responses', async () => {
    const successClient = createApiClient(
      () => apiBaseUrl,
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ entries: [] })),
    )
    await expect(successClient.request('/leaderboard/global')).resolves.toEqual({ entries: [] })
  })

  it.each([401, 403, 404, 500])('reports API error status %i', async (status) => {
    const errorClient = createApiClient(
      () => apiBaseUrl,
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ error: 'Request rejected' }, status)),
    )
    await expect(errorClient.request('/leaderboard/global')).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'http',
      status,
      message: 'Request rejected',
    })
  })

  it('reports network and malformed response errors', async () => {
    const networkClient = createApiClient(
      () => apiBaseUrl,
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('network failure')),
    )
    await expect(networkClient.request('/levels')).rejects.toMatchObject({
      kind: 'network',
    })

    const malformedClient = createApiClient(
      () => apiBaseUrl,
      vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      })),
    )
    await expect(malformedClient.request('/levels')).rejects.toMatchObject({
      kind: 'invalid-response',
      status: 200,
    })
  })
})

describe('public puzzle API integrations', () => {
  it('calls the backend endpoints and validates their actual response envelopes', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ images: [] }))
      .mockResolvedValueOnce(jsonResponse({ levels: [] }))
      .mockResolvedValueOnce(jsonResponse({ entries: [] }))
    const api = createPuzzleApi(createApiClient(() => apiBaseUrl, fetcher))

    await expect(api.getImages()).resolves.toEqual([])
    await expect(api.getLevels()).resolves.toEqual([])
    await expect(api.getGlobalLeaderboard()).resolves.toEqual([])

    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      `${apiBaseUrl}/images`,
      `${apiBaseUrl}/levels`,
      `${apiBaseUrl}/leaderboard/global`,
    ])
  })

  it('accepts Prisma-backed image, level, and leaderboard records', async () => {
    const timestamp = '2025-01-01T00:00:00.000Z'
    const image = {
      id: 'image-1',
      source: 'LIBRARY',
      status: 'VISIBLE',
      title: 'Puzzle image',
      category: null,
      originalUrl: 'original-image-reference',
      thumbnailUrl: 'thumbnail-image-reference',
      publicId: null,
      mimeType: 'image/jpeg',
      width: 800,
      height: 600,
      fileSize: 1024,
      uploaderId: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const level = {
      id: 'level-1',
      number: 1,
      name: 'Starter',
      gridColumns: 3,
      gridRows: 3,
      enabled: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    const entry = {
      id: 'result-1',
      sessionId: 'session-1',
      participantId: 'participant-1',
      userId: 'user-1',
      levelId: 'level-1',
      elapsedMs: 12000,
      valid: true,
      suspicious: false,
      rank: null,
      completedAt: timestamp,
      createdAt: timestamp,
      user: { id: 'user-1', displayName: 'Player', avatarUrl: 'avatar-reference' },
    }
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ images: [image] }))
      .mockResolvedValueOnce(jsonResponse({ levels: [level] }))
      .mockResolvedValueOnce(jsonResponse({ entries: [entry] }))
    const api = createPuzzleApi(createApiClient(() => apiBaseUrl, fetcher))

    await expect(api.getImages()).resolves.toEqual([image])
    await expect(api.getLevels()).resolves.toEqual([level])
    await expect(api.getGlobalLeaderboard()).resolves.toEqual([entry])
  })

  it('rejects response envelopes that do not match the backend schema', async () => {
    const client = createApiClient(
      () => apiBaseUrl,
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ levels: [{ level: 1 }] })),
    )
    await expect(createPuzzleApi(client).getLevels()).rejects.toBeInstanceOf(ApiError)
  })
})
