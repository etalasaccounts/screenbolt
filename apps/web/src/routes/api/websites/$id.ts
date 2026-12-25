import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser } from '#/features/accounts/session.ts'
import { readGithubRepository } from '#/features/website-feedback/github-repository.ts'
import { WebsiteService } from '#/features/website-feedback/website.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const changesSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  audience: z.enum(['everyone', 'link']).optional(),
  isHidden: z.boolean().optional(),
  githubRepository: z
    .string()
    .max(200)
    .refine((value) => readGithubRepository(value) === value)
    .nullable()
    .optional(),
  unknownHost: z.enum(['add', 'ignore']).optional(),
})

export const Route = createFileRoute('/api/websites/$id')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const parsed = changesSchema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)

          return ok(await WebsiteService.updateWebsite(user.activeWorkspaceId, params.id, parsed.data))
        } catch (error) {
          return handleApiError(error, 'PATCH /api/websites/[id]')
        }
      },
      DELETE: async ({ params }) => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          await WebsiteService.removeWebsite(user.activeWorkspaceId, params.id)
          return ok(null)
        } catch (error) {
          return handleApiError(error, 'DELETE /api/websites/[id]')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
