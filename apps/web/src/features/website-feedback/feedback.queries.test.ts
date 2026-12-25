import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { addUser, addVideo, addWorkspace, emptyDatabase } from '#/shared/db/test-records.ts'

const storage = vi.hoisted(() => ({
  isStorageConfigured: () => true,
  putObject: vi.fn(async (pathname: string) => ({ url: `https://cdn.example.test/${pathname}`, pathname })),
  deleteObject: vi.fn(async () => undefined),
}))
vi.mock('#/shared/storage/bunny.ts', () => storage)

import { CommentService } from './comment.service.ts'
import { type VisitorComment, VisitorService } from './visitor.service.ts'
import { WebsiteService } from './website.service.ts'

const MAYA = 'a'.repeat(64)
const OWEN = 'b'.repeat(64)
const HOST = 'staging.harborandpine.com'
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0])

beforeEach(async () => {
  vi.stubEnv('AUTH_SECRET', 'test-secret')
  storage.putObject.mockClear()
  storage.deleteObject.mockClear()
  await emptyDatabase()
})

async function setUp() {
  const user = await addUser()
  const workspace = await addWorkspace(user.id, 'Acme Studio')
  const website = await WebsiteService.addWebsite(workspace.id, `https://${HOST}/`)
  return { user, workspace, website }
}

const aComment = (values: Partial<VisitorComment> = {}): VisitorComment => ({
  id: randomUUID(),
  name: 'Maya Lindqvist',
  body: 'Continue to where?',
  pageUrl: `https://${HOST}/trips?feedback=on`,
  pageTitle: 'Trips',
  selector: 'main > a',
  pinX: 0.2,
  pinY: 0.5,
  browser: 'Safari 26',
  screenWidth: 1440,
  screenHeight: 900,
  ...values,
})

const send = (code: string, values?: Partial<VisitorComment>, token = MAYA, image: typeof JPEG | null = null) =>
  VisitorService.sendComment(code, token, '1.1.1.1', aComment(values), image)

describe('websites', () => {
  it('adds an address once per workspace, and again after it was removed', async () => {
    const { user, workspace, website } = await setUp()
    expect(website).toMatchObject({ host: HOST, name: 'Harborandpine', audience: 'everyone', lastSeenAt: null })
    await expect(WebsiteService.addWebsite(workspace.id, HOST)).rejects.toMatchObject({ status: 409 })
    await expect(WebsiteService.addWebsite(workspace.id, 'harbor')).rejects.toMatchObject({ status: 400 })

    const other = await addWorkspace(user.id)
    expect((await WebsiteService.addWebsite(other.id, HOST)).code).not.toBe(website.code)

    await WebsiteService.removeWebsite(workspace.id, website.id)
    expect(await WebsiteService.listWebsites(workspace.id)).toEqual([])
    await WebsiteService.addWebsite(workspace.id, HOST)
  })

  it('counts the comments per status', async () => {
    const { workspace, website } = await setUp()
    const { id } = await send(website.code)
    await send(website.code)
    await CommentService.updateComment(workspace.id, id, { status: 'doing' })
    expect(await WebsiteService.listWebsites(workspace.id)).toMatchObject([
      { newCount: 1, doingCount: 1, totalCount: 2 },
    ])
    expect(await WebsiteService.countNewComments(workspace.id)).toBe(1)
  })

  it('shows the button on known addresses only, and offers to add another one', async () => {
    const { workspace, website } = await setUp()
    expect(await VisitorService.visit(website.code, HOST)).toEqual({
      state: 'on',
      name: 'Harborandpine',
      workspaceName: 'Acme Studio',
      audience: 'everyone',
    })
    expect(await VisitorService.visit('unknown', HOST)).toEqual({ state: 'unknown' })
    expect(await VisitorService.visit(website.code, 'harborandpine.com')).toEqual({ state: 'unknown' })

    const [seen] = await WebsiteService.listWebsites(workspace.id)
    expect(seen).toMatchObject({ lastSeenAt: expect.any(String), unknownHost: 'harborandpine.com' })

    await WebsiteService.updateWebsite(workspace.id, website.id, { unknownHost: 'add' })
    expect(await VisitorService.visit(website.code, 'www.harborandpine.com')).toMatchObject({ state: 'on' })
  })

  it('switches the button off for a hidden or removed website', async () => {
    const { workspace, website } = await setUp()
    await WebsiteService.updateWebsite(workspace.id, website.id, { isHidden: true })
    expect(await VisitorService.visit(website.code, HOST)).toEqual({ state: 'off', workspaceName: 'Acme Studio' })
    await expect(send(website.code)).rejects.toMatchObject({ status: 404 })
  })

  it('keeps the GitHub repository until the team removes it', async () => {
    const { workspace, website } = await setUp()
    const repository = 'acme/website'
    await WebsiteService.updateWebsite(workspace.id, website.id, { githubRepository: repository })
    expect(await WebsiteService.updateWebsite(workspace.id, website.id, { name: 'Harbor' })).toMatchObject({
      githubRepository: repository,
    })
    expect(await WebsiteService.updateWebsite(workspace.id, website.id, { githubRepository: null })).toMatchObject({
      githubRepository: null,
    })
  })
})

describe('comments from a client', () => {
  it('saves a comment with its screenshot once, even when it is sent twice', async () => {
    const { workspace, website } = await setUp()
    const id = randomUUID()
    await send(website.code, { id }, MAYA, JPEG)
    await send(website.code, { id }, MAYA, JPEG)

    const { comments } = await CommentService.listComments(workspace.id, {})
    expect(comments).toHaveLength(1)
    expect(comments[0]).toMatchObject({
      id,
      author: 'Maya Lindqvist',
      status: 'new',
      pageUrl: `https://${HOST}/trips`,
      screenshotUrl: expect.stringMatching(/\/feedback\/.+\.jpg$/),
    })
    expect(storage.putObject).toHaveBeenCalledTimes(1)
  })

  it('refuses another website and a file that is no picture', async () => {
    const { website } = await setUp()
    await expect(send(website.code, { pageUrl: 'https://evil.com/' })).rejects.toMatchObject({ status: 400 })
    const script = new TextEncoder().encode('<script>')
    await expect(send(website.code, {}, MAYA, script)).rejects.toMatchObject({ status: 400 })
  })

  it('stops one address after 60 comments', async () => {
    const { website } = await setUp()
    for (let index = 0; index < 60; index++) await send(website.code)
    await expect(send(website.code)).rejects.toMatchObject({ status: 429 })
    await VisitorService.sendComment(website.code, OWEN, '2.2.2.2', aComment(), null)
  })

  it('shows a visitor only their own comments', async () => {
    const { website } = await setUp()
    const { id } = await send(website.code)
    expect((await VisitorService.listComments(website.code, MAYA)).comments.map((comment) => comment.id)).toEqual([id])
    expect(await VisitorService.listComments(website.code, OWEN)).toEqual({ comments: [] })

    await send(website.code, { name: 'Owen' }, OWEN)
    await expect(VisitorService.reply(website.code, OWEN, '1.1.1.1', id, 'Hi')).rejects.toMatchObject({ status: 404 })
    await expect(VisitorService.answer(website.code, OWEN, id, 'good')).rejects.toMatchObject({ status: 404 })
  })

  it('takes a comment back to the team when the client says "not yet"', async () => {
    const { workspace, website } = await setUp()
    const { id } = await send(website.code)
    await CommentService.updateComment(workspace.id, id, { status: 'done' })
    await VisitorService.answer(website.code, MAYA, id, 'not_yet')
    expect((await CommentService.getComment(workspace.id, id)).comment).toMatchObject({
      status: 'doing',
      verdict: 'not_yet',
    })
  })
})

describe('comments for the team', () => {
  it('answers with a video, and shows when the client saw it', async () => {
    const { user, workspace, website } = await setUp()
    const { id } = await send(website.code)
    const video = await addVideo(user.id, workspace.id, { duration: 24 })
    await CommentService.reply(workspace.id, id, { authorId: user.id, body: 'How about this?', videoId: video.id })

    const [seenByMaya] = (await VisitorService.listComments(website.code, MAYA)).comments
    expect(seenByMaya?.replies).toMatchObject([
      { isOwn: false, author: 'Dana', body: 'How about this?', video: { id: video.id, duration: 24 }, isSeen: false },
    ])
    await VisitorService.markSeen(website.code, MAYA, id)
    expect((await CommentService.getComment(workspace.id, id)).replies).toMatchObject([{ isSeen: true }])
  })

  it('refuses a video and a person of another workspace', async () => {
    const { user, workspace, website } = await setUp()
    const { id } = await send(website.code)
    const stranger = await addUser({ name: 'Sam' })
    const other = await addWorkspace(stranger.id)
    const video = await addVideo(stranger.id, other.id)
    const reply = { authorId: user.id, body: 'Look', videoId: video.id }
    await expect(CommentService.reply(workspace.id, id, reply)).rejects.toMatchObject({ status: 400 })
    const change = { assigneeId: stranger.id }
    await expect(CommentService.updateComment(workspace.id, id, change)).rejects.toMatchObject({ status: 400 })
  })

  it('hides everything from another workspace', async () => {
    const { workspace, website } = await setUp()
    const { id } = await send(website.code)
    const other = await addWorkspace((await addUser()).id)
    const refused = { status: 404 }
    expect((await CommentService.listComments(other.id, {})).comments).toEqual([])
    await expect(CommentService.getComment(other.id, id)).rejects.toMatchObject(refused)
    await expect(CommentService.updateComment(other.id, id, { status: 'done' })).rejects.toMatchObject(refused)
    await expect(CommentService.deleteComment(other.id, id, false)).rejects.toMatchObject(refused)
    await expect(WebsiteService.updateWebsite(other.id, website.id, { name: 'X' })).rejects.toMatchObject(refused)
    await expect(WebsiteService.removeWebsite(other.id, website.id)).rejects.toMatchObject(refused)
    expect((await CommentService.listComments(workspace.id, {})).comments).toHaveLength(1)
  })

  it('loads the next page', async () => {
    const { workspace, website } = await setUp()
    for (let index = 0; index < 31; index++) await send(website.code)
    const first = await CommentService.listComments(workspace.id, { status: 'new', websiteId: website.id })
    expect(first.comments).toHaveLength(30)
    const second = await CommentService.listComments(workspace.id, { cursor: first.nextCursor ?? '' })
    expect(second).toMatchObject({ comments: [{ body: 'Continue to where?' }], nextCursor: null })
    expect(first.comments.map(({ id }) => id)).not.toContain(second.comments[0]?.id)
  })

  it('deletes a comment with its screenshot, and blocks its visitor', async () => {
    const { workspace, website } = await setUp()
    const { id } = await send(website.code, {}, MAYA, JPEG)
    await CommentService.deleteComment(workspace.id, id, true)
    expect(storage.deleteObject).toHaveBeenCalledTimes(1)
    await expect(send(website.code)).rejects.toMatchObject({ status: 403 })
    await send(website.code, {}, OWEN)
  })
})

describe('comments from the team', () => {
  it('saves a comment from the extension once, under the name of the writer', async () => {
    const { user, workspace, website } = await setUp()
    const { name: _, ...values } = aComment()
    const add = (pageUrl = values.pageUrl, workspaceId = workspace.id) =>
      CommentService.addComment(workspaceId, user.id, { ...values, pageUrl, websiteId: website.id }, JPEG)
    await add()
    await add()

    const { comments, total } = await CommentService.listComments(workspace.id, {})
    expect(total).toBe(1)
    expect(comments[0]).toMatchObject({ author: user.name, isFromVisitor: false, pageUrl: `https://${HOST}/trips` })
    expect(storage.putObject).toHaveBeenCalledTimes(1)

    await expect(add('https://evil.com/')).rejects.toMatchObject({ status: 400 })
    const other = await addWorkspace(user.id)
    await expect(add(undefined, other.id)).rejects.toMatchObject({ status: 404 })
  })

  it('filters by the person who is on it', async () => {
    const { user, workspace, website } = await setUp()
    const { id } = await send(website.code)
    await send(website.code)
    await CommentService.updateComment(workspace.id, id, { assigneeId: user.id })
    const page = await CommentService.listComments(workspace.id, { assigneeId: user.id })
    expect(page).toMatchObject({ total: 1, comments: [{ id }] })
  })
})
