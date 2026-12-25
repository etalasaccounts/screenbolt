import { z } from 'zod'

const fraction = z.number().min(0).max(1)
const pixels = z.number().int().min(0).max(100_000)

/** What every new comment has, from a client or from the team. */
export const newCommentSchema = z.object({
  /** Made by the sender, who can then send a comment again without a second copy. */
  id: z.uuid(),
  body: z.string().trim().min(1).max(5000),
  pageUrl: z.string().max(2000),
  pageTitle: z.string().trim().max(200),
  selector: z.string().max(1000).nullable(),
  pinX: fraction,
  pinY: fraction,
  browser: z.string().max(100),
  screenWidth: pixels,
  screenHeight: pixels,
})

/** The form has the comment as JSON, and the screenshot as a file when there is one. Returns null when it is not right. */
export async function readCommentForm<T>(request: Request, schema: z.ZodType<T>) {
  try {
    const form = await request.formData()
    const text = form.get('comment')
    const screenshot = form.get('screenshot')
    const comment = schema.safeParse(typeof text === 'string' ? JSON.parse(text) : null)
    if (!comment.success) return null
    return {
      comment: comment.data,
      screenshot: screenshot instanceof File ? new Uint8Array(await screenshot.arrayBuffer()) : null,
    }
  } catch {
    return null
  }
}
