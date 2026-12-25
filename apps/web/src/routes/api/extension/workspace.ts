import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getCurrentUser, getCurrentUserOrToken } from '#/features/accounts/session.ts'
import { DeviceService } from '#/features/devices/device.service.ts'
import { WebsiteService } from '#/features/website-feedback/website.service.ts'
import { WorkspaceService } from '#/features/workspaces/workspace.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const switchSchema = z.object({ workspaceId: z.string().min(1) })

/** For the Chrome extension: where it saves to, and the websites that the person can comment on. */
export const Route = createFileRoute('/api/extension/workspace')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)

          const workspaces = await WorkspaceService.getWorkspacesForUser(user.id)
          const websites = await WebsiteService.listForWorkspaces(workspaces.map(({ id }) => id))
          return ok({
            workspaceId: user.activeWorkspaceId,
            workspaces: workspaces.map(({ id, name }) => ({ id, name })),
            websites,
          })
        } catch (error) {
          return handleApiError(error, 'GET /api/extension/workspace')
        }
      },
      PUT: async ({ request }) => {
        try {
          let user = await getCurrentUser()
          if (!user) user = await getCurrentUserOrToken(request)
          if (!user) return fail('Unauthorized', 'UNAUTHORIZED', 401)
          const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
          if (!token) return fail('This needs a device token', 'UNAUTHORIZED', 401)

          const parsed = switchSchema.safeParse(await request.json())
          if (!parsed.success) return fail('workspaceId is required', 'BAD_REQUEST', 400)

          await DeviceService.moveToWorkspace(token, user.id, parsed.data.workspaceId)
          return ok({ workspaceId: parsed.data.workspaceId })
        } catch (error) {
          return handleApiError(error, 'PUT /api/extension/workspace')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
