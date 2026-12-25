/** Turns "https://github.com/acme/website/issues" or "acme/website" into "acme/website". Returns null when it is neither. */
export function readGithubRepository(input: string): string | null {
  const path = input.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
  const match = /^([a-z\d](?:[a-z\d-]{0,38}))\/([\w.-]{1,100})(?:[/?#].*)?$/i.exec(path)
  const [, owner, name] = match ?? []
  const repository = name?.replace(/\.git$/, '')
  if (!owner || !repository || /^\.+$/.test(repository)) return null
  return `${owner}/${repository}`
}
