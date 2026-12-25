import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'

import { db } from '#/shared/db/client.ts'
import { pairingRequests } from '#/shared/db/schema.ts'
import { addUser, addWorkspace, emptyDatabase } from '#/shared/db/test-records.ts'
import {
  approvePairingRequest,
  attachTokenToPairing,
  createPairingRequest,
  getPairingRequest,
  takePairingToken,
} from './pairing.queries.server.ts'

beforeEach(emptyDatabase)

async function approvedRequest(code: string) {
  const user = await addUser()
  const workspace = await addWorkspace(user.id)
  await createPairingRequest(code)
  return approvePairingRequest(code, user.id, workspace.id)
}

describe('device pairing', () => {
  it('hands out the token once, even to requests at the same time', async () => {
    await approvedRequest('code-1')
    await attachTokenToPairing('code-1', 'secret')

    const taken = await Promise.all([1, 2, 3, 4].map(() => takePairingToken('code-1')))
    expect(taken.filter((token) => token !== null)).toEqual(['secret'])
    expect(await takePairingToken('code-1')).toBeNull()
  })

  it('does not store a token before someone approves', async () => {
    await createPairingRequest('code-1')
    expect(await attachTokenToPairing('code-1', 'secret')).toBeNull()
    expect(await takePairingToken('code-1')).toBeNull()
  })

  it('approves a request once', async () => {
    const approved = await approvedRequest('code-1')
    expect(approved?.status).toBe('approved')
    expect(await approvePairingRequest('code-1', approved?.userId ?? '', approved?.workspaceId ?? '')).toBeNull()
  })

  it('expires a request that nobody approved in time', async () => {
    await createPairingRequest('code-1')
    await db
      .update(pairingRequests)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(pairingRequests.id, 'code-1'))
    expect((await getPairingRequest('code-1'))?.status).toBe('expired')
    expect(await getPairingRequest('unknown')).toBeNull()
  })
})
