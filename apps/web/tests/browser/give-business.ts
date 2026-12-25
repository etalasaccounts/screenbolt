import postgres from 'postgres'

import { databaseUrl } from '../database-setup.ts'

/** Puts an account on Business, because the tests cannot pay. */
export async function giveBusiness(email: string, seats: number): Promise<void> {
  const client = postgres(databaseUrl, { max: 1 })
  await client`
    insert into subscriptions (id, user_id, plan, status, seats, current_period_end)
    select gen_random_uuid(), id, 'business', 'active', ${seats}, now() + interval '15 days' from users where email = ${email}
    on conflict (user_id) do update set plan = 'business', status = 'active', seats = ${seats}`
  await client.end()
}
