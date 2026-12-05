import { z } from 'zod'
import { ApiError, apiClient, type ApiClient } from './client'

const imageSchema = z.object({
  id: z.string(),
  source: z.enum(['LIBRARY', 'UPLOAD']),
  status: z.enum(['VISIBLE', 'HIDDEN', 'DELETED']),
  title: z.string(),
  category: z.string().nullable(),
  originalUrl: z.string(),
  thumbnailUrl: z.string(),
  publicId: z.string().nullable(),
  mimeType: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  fileSize: z.number().int(),
  uploaderId: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

const levelSchema = z.object({
  id: z.string(),
  number: z.number().int(),
  name: z.string(),
  gridColumns: z.number().int(),
  gridRows: z.number().int(),
  enabled: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

const leaderboardEntrySchema = z.object({
  id: z.string(),
  sessionId: z.string(),
  participantId: z.string(),
  userId: z.string(),
  levelId: z.string(),
  elapsedMs: z.number().int(),
  valid: z.boolean(),
  suspicious: z.boolean(),
  rank: z.number().int().nullable(),
  completedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  user: z.object({
    id: z.string(),
    displayName: z.string(),
    avatarUrl: z.string().nullable(),
  }),
})

const imagesResponseSchema = z.object({ images: z.array(imageSchema) })
const levelsResponseSchema = z.object({ levels: z.array(levelSchema) })
const leaderboardResponseSchema = z.object({ entries: z.array(leaderboardEntrySchema) })

export type PuzzleImage = z.infer<typeof imageSchema>
export type PuzzleLevel = z.infer<typeof levelSchema>
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>

function parseResponse<T>(schema: z.ZodType<T>, response: unknown) {
  const parsed = schema.safeParse(response)
  if (!parsed.success) {
    throw new ApiError('The API response did not match the expected data format.', 'invalid-response')
  }
  return parsed.data
}

export function createPuzzleApi(client: ApiClient = apiClient) {
  return {
    async getImages(signal?: AbortSignal) {
      const response = await client.request<unknown>('/images', { signal })
      return parseResponse(imagesResponseSchema, response).images
    },
    async getLevels(signal?: AbortSignal) {
      const response = await client.request<unknown>('/levels', { signal })
      return parseResponse(levelsResponseSchema, response).levels
    },
    async getGlobalLeaderboard(signal?: AbortSignal) {
      const response = await client.request<unknown>('/leaderboard/global', { signal })
      return parseResponse(leaderboardResponseSchema, response).entries
    },
  }
}

export const puzzleApi = createPuzzleApi()
