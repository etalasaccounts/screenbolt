import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { fail, handleApiError, ok } from '#/shared/http/api-response.ts'
import { methodNotAllowed } from '#/shared/http/method-not-allowed.ts'

const MAX_REPORT_LENGTH = 10_000
const text = z.string().max(2000).optional()
const reportSchema = z.object({
  'csp-report': z.object({
    'document-uri': text,
    'blocked-uri': text,
    'effective-directive': text,
    'violated-directive': text,
  }),
})

/** Leaves out the rest of an address, because it can hold a name or a secret. */
function originOf(address = ''): string {
  return URL.canParse(address) ? new URL(address).origin : address.slice(0, 30)
}

/** The first folder only: a full path can hold the token of an invite. */
function sectionOf(address = ''): string {
  return URL.canParse(address) ? `/${new URL(address).pathname.split('/')[1]}` : ''
}

export const Route = createFileRoute('/api/csp-report')({
  server: {
    handlers: {
      /** Browsers send what the Content-Security-Policy would block. */
      POST: async ({ request }) => {
        try {
          const body = await request.text()
          if (body.length > MAX_REPORT_LENGTH) return fail('Report too long', 'VALIDATION_ERROR', 400)
          const parsed = reportSchema.safeParse(JSON.parse(body))
          if (!parsed.success) return fail('Invalid report', 'VALIDATION_ERROR', 400)

          const report = parsed.data['csp-report']
          console.warn('[csp]', {
            rule: report['effective-directive'] ?? report['violated-directive'],
            blocked: originOf(report['blocked-uri']),
            page: sectionOf(report['document-uri']),
          })
          return ok(null)
        } catch (error) {
          if (error instanceof SyntaxError) return fail('Invalid report', 'VALIDATION_ERROR', 400)
          return handleApiError(error, 'POST /api/csp-report')
        }
      },
      ANY: methodNotAllowed,
    },
  },
})
