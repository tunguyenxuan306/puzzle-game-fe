export type ApiErrorKind = 'configuration' | 'network' | 'http' | 'invalid-response'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number

  constructor(
    message: string,
    kind: ApiErrorKind,
    status?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

export type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  accessToken?: string
  credentials?: RequestCredentials
  body?: unknown
  signal?: AbortSignal
}

export type ApiClient = {
  request<T>(path: string, options?: ApiRequestOptions): Promise<T>
}

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

export function normalizeApiBaseUrl(rawUrl: string | undefined) {
  if (!rawUrl?.trim()) {
    throw new ApiError('VITE_API_URL is required.', 'configuration')
  }

  let url: URL
  try {
    url = new URL(rawUrl.trim())
  } catch {
    throw new ApiError('VITE_API_URL must be a valid absolute URL.', 'configuration')
  }

  const isLocalHost = localHosts.has(url.hostname)
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHost))
    || url.username
    || url.password
    || url.search
    || url.hash
  ) {
    throw new ApiError('VITE_API_URL must use HTTPS except for localhost and must not contain credentials, query, or hash.', 'configuration')
  }

  if (url.pathname.replace(/\/+$/, '') !== '/api/v1') {
    throw new ApiError('VITE_API_URL must end with /api/v1.', 'configuration')
  }

  return `${url.origin}/api/v1`
}

export function buildApiUrl(apiBaseUrl: string, path: string) {
  const baseUrl = normalizeApiBaseUrl(apiBaseUrl)
  const normalizedPath = path.trim().replace(/^\/+/, '')

  if (
    !normalizedPath
    || normalizedPath === 'api/v1'
    || normalizedPath.startsWith('api/v1/')
    || normalizedPath.split('/').includes('..')
    || /^[a-z][a-z\d+.-]*:/i.test(normalizedPath)
  ) {
    throw new ApiError('API path must be relative to the configured /api/v1 base URL.', 'configuration')
  }

  return new URL(normalizedPath, `${baseUrl}/`).toString()
}

function isJsonContentType(contentType: string) {
  return contentType.includes('application/json') || contentType.includes('+json')
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (
    typeof payload === 'object'
    && payload !== null
    && 'error' in payload
    && typeof payload.error === 'string'
  ) {
    return payload.error
  }
  return fallback
}

export function createApiClient(
  getBaseUrl: () => string | undefined,
  fetcher: typeof fetch = fetch,
): ApiClient {
  return {
    async request<T>(path: string, options: ApiRequestOptions = {}) {
      const baseUrl = normalizeApiBaseUrl(getBaseUrl())
      const url = buildApiUrl(baseUrl, path)
      const headers = new Headers({ Accept: 'application/json' })
      if (options.accessToken) {
        headers.set(
          'Authorization',
          /^Bearer\s/i.test(options.accessToken) ? options.accessToken : `Bearer ${options.accessToken}`,
        )
      }

      let body: BodyInit | undefined
      if (options.body instanceof FormData) {
        body = options.body
      } else if (options.body !== undefined) {
        headers.set('Content-Type', 'application/json')
        body = JSON.stringify(options.body)
      }

      let response: Response
      try {
        response = await fetcher(url, {
          method: options.method ?? 'GET',
          headers,
          body,
          credentials: options.credentials ?? 'omit',
          signal: options.signal,
        })
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') throw error
        throw new ApiError('Unable to connect to the API. Check the network and CORS configuration.', 'network')
      }

      const responseText = await response.text()
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''

      if (!response.ok) {
        let payload: unknown
        if (responseText && isJsonContentType(contentType)) {
          try {
            payload = JSON.parse(responseText)
          } catch {
            payload = undefined
          }
        }
        throw new ApiError(
          getErrorMessage(payload, `API request failed with status ${response.status}.`),
          'http',
          response.status,
        )
      }

      if (response.status === 204 && !responseText) return undefined as T
      if (!responseText || !isJsonContentType(contentType)) {
        throw new ApiError('The API returned an empty or non-JSON response.', 'invalid-response', response.status)
      }

      try {
        return JSON.parse(responseText) as T
      } catch {
        throw new ApiError('The API returned invalid JSON.', 'invalid-response', response.status)
      }
    },
  }
}

export const apiClient = createApiClient(() => import.meta.env.VITE_API_URL)
