import { count, eq } from 'drizzle-orm'
import { db } from '#/shared/db/client.ts'
import { videos } from '#/shared/db/schema.ts'

export async function countUserVideos(userId: string): Promise<number> {
  const [row] = await db.select({ total: count() }).from(videos).where(eq(videos.userId, userId))

  return row?.total ?? 0
}
