import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { WebsiteService } from '#/features/website-feedback/website.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const addSchema = z.object({ address: z.string().max(2000) })

export const Route = createFileRoute('/api/websites/')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const [websites, members] = await Promise.all([
            WebsiteService.listWebsites(user.activeWorkspaceId),
            WebsiteService.listMembers(user.activeWorkspaceId),
          ])
          return ok({ websites, members })
        } catch (error) {
          return handleApiError(error, 'GET /api/websites')
        }
      },
      POST: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          // The extension adds the website that is open.
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          if (!user.activeWorkspaceId) return fail('No workspace found', 'NOT_FOUND', 404)

          const parsed = addSchema.safeParse(await request.json())
          if (!parsed.success) return fail('Invalid request body', 'BAD_REQUEST', 400)

          return ok(await WebsiteService.addWebsite(user.activeWorkspaceId, parsed.data.address), 201)
        } catch (error) {
          return handleApiError(error, 'POST /api/websites')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
