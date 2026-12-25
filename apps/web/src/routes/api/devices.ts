import { createFileRoute } from '@tanstack/react-router'
import { getCurrentUser } from '#/features/accounts/session.ts'
import { DeviceService } from '#/features/devices/device.service.ts'
import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

export const Route = createFileRoute('/api/devices')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const user = await getCurrentUser()
          if (!user) {
            return fail('Unauthorized', 'UNAUTHORIZED', 401)
          }
          const devices = await DeviceService.getDeviceTokens(user.id)
          return ok(devices)
        } catch (error) {
          return handleApiError(error, 'GET /api/devices')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
