interface Dated {
  createdAt: string
}

export interface VideoGroup<Video> {
  title: string
  videos: Video[]
}

/** Midnight at the start of Monday. */
function startOfWeek(now: Date): Date {
  const daysSinceMonday = (now.getDay() + 6) % 7
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday)
}

function groupTitle(createdAt: Date, now: Date): string {
  if (createdAt >= startOfWeek(now)) return 'This week'
  const month = createdAt.toLocaleDateString('en-US', { month: 'long' })
  if (createdAt.getFullYear() !== now.getFullYear()) return `${month} ${createdAt.getFullYear()}`
  return createdAt.getMonth() === now.getMonth() ? `Earlier in ${month}` : month
}

/** Splits a list that is newest first into this week, the rest of this month, and one group for each month before. */
export function groupVideos<Video extends Dated>(videos: Video[], now: Date): VideoGroup<Video>[] {
  const groups: VideoGroup<Video>[] = []
  for (const video of videos) {
    const title = groupTitle(new Date(video.createdAt), now)
    const last = groups.at(-1)
    if (last?.title === title) last.videos.push(video)
    else groups.push({ title, videos: [video] })
  }
  return groups
}
