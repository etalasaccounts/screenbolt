/** Browser side of the login endpoints under /api/auth, which auth.ts serves. */

async function postAuthForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean; url: string }> {
  const csrfResponse = await fetch('/api/auth/csrf')
  const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string }

  const response = await fetch(`/api/auth/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      // Asks for the next address as JSON instead of a redirect.
      'X-Auth-Return-Redirect': '1',
    },
    body: new URLSearchParams({ ...fields, csrfToken }),
  })
  const { url } = (await response.json()) as { url: string }
  return { ok: response.ok, url }
}

/** Returns false when the email or the password is wrong. */
export async function signInWithPassword(email: string, password: string): Promise<boolean> {
  const { ok, url } = await postAuthForm('callback/credentials', {
    email,
    password,
    callbackUrl: window.location.href,
  })
  return ok && !new URL(url).searchParams.has('error')
}

/** Leaves the page for Google, which returns the visitor to `callbackUrl`. */
export async function signInWithGoogle(callbackUrl: string): Promise<void> {
  const { url } = await postAuthForm('signin/google', { callbackUrl })
  window.location.href = url
}

/** A full page load, so nothing of the account stays in memory. */
export async function signOut(callbackUrl = '/'): Promise<void> {
  const { url } = await postAuthForm('signout', { callbackUrl })
  window.location.href = url
}
