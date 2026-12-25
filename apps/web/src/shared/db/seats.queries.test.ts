import { beforeEach, expect, it } from 'vitest'

import { getPremiumOfTeam, getSeats } from './seats.queries.server.ts'
import { upsertSubscription } from './subscriptions.queries.server.ts'
import { addMember, addUser, addWorkspace, emptyDatabase } from './test-records.ts'

beforeEach(emptyDatabase)

async function addTeam() {
  const [owner, member] = [await addUser({ name: 'Dana' }), await addUser({ name: 'Sam' })]
  const workspace = await addWorkspace(owner.id, 'Studio')
  await addMember(workspace.id, member.id)
  return { owner, member }
}

it('covers the members of a workspace while the Premium plan of its owner runs', async () => {
  const { owner, member } = await addTeam()
  const team = { ownerName: 'Dana', workspaceName: 'Studio' }
  expect(await getPremiumOfTeam(member.id)).toBeNull()

  await upsertSubscription({ userId: owner.id, plan: 'premium', status: 'cancelling', seats: 2 })
  expect(await getPremiumOfTeam(member.id)).toEqual(team)
  // The owner has the plan already.
  expect(await getPremiumOfTeam(owner.id)).toBeNull()

  await upsertSubscription({ userId: owner.id, plan: 'premium', status: 'active', currentPeriodEnd: new Date(0) })
  expect(await getPremiumOfTeam(member.id)).toBeNull()
  await upsertSubscription({ userId: owner.id, plan: 'free', status: 'active', currentPeriodEnd: null })
  expect(await getPremiumOfTeam(member.id)).toBeNull()
})

it('counts the people, and has one seat without Premium', async () => {
  const { owner } = await addTeam()
  expect(await getSeats(owner.id)).toEqual({ hasPremium: false, seats: 1, people: 2 })
  await upsertSubscription({ userId: owner.id, plan: 'premium', status: 'active', seats: 4 })
  expect(await getSeats(owner.id)).toEqual({ hasPremium: true, seats: 4, people: 2 })
  expect(await getSeats((await addUser()).id)).toEqual({ hasPremium: false, seats: 1, people: 1 })
})
