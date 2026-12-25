import { beforeEach, describe, expect, it } from 'vitest'

import {
  createDeviceToken,
  findValidDeviceToken,
  listDeviceTokens,
  moveDeviceToken,
  revokeDeviceToken,
  touchDeviceToken,
} from './device-tokens.queries.server.ts'
import { addUser, addWorkspace, emptyDatabase } from './test-records.ts'

beforeEach(emptyDatabase)

async function pairedDevice() {
  const user = await addUser()
  const workspace = await addWorkspace(user.id)
  const { token, row } = await createDeviceToken(user.id, workspace.id)
  return { user, workspace, token, id: row?.id ?? '' }
}

describe('device tokens', () => {
  it('finds a device by its token, and stores only a hash of it', async () => {
    const device = await pairedDevice()
    const found = await findValidDeviceToken(device.token)
    expect(found).toMatchObject({ id: device.id, userId: device.user.id, workspaceId: device.workspace.id })
    expect(JSON.stringify(found)).not.toContain(device.token)
    expect(await findValidDeviceToken('sbt_unknown')).toBeNull()
  })

  it('refuses a revoked device', async () => {
    const device = await pairedDevice()
    expect(await revokeDeviceToken(device.id, device.user.id)).not.toBeNull()
    expect(await findValidDeviceToken(device.token)).toBeNull()
  })

  it('does not let someone revoke or see the device of another user', async () => {
    const device = await pairedDevice()
    const other = await addUser()
    expect(await revokeDeviceToken(device.id, other.id)).toBeNull()
    expect(await listDeviceTokens(other.id)).toEqual([])
    expect(await findValidDeviceToken(device.token)).not.toBeNull()
  })

  it('moves a device to another workspace, for its owner only', async () => {
    const device = await pairedDevice()
    const next = await addWorkspace(device.user.id)
    const other = await addUser()
    expect(await moveDeviceToken(device.token, other.id, next.id)).toBe(false)
    expect(await moveDeviceToken(device.token, device.user.id, next.id)).toBe(true)
    expect(await findValidDeviceToken(device.token)).toMatchObject({ workspaceId: next.id })
  })

  it('remembers when a device was used', async () => {
    const device = await pairedDevice()
    await touchDeviceToken(device.id)
    expect((await listDeviceTokens(device.user.id))[0]?.lastUsedAt).toBeInstanceOf(Date)
  })
})
