export const MIN_PASSWORD_LENGTH = 8

const words = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']

/** What is wrong with a new password, or null. */
export function passwordProblem(password: string): string | null {
  const missing = MIN_PASSWORD_LENGTH - password.length
  if (missing <= 0) return null
  if (missing === MIN_PASSWORD_LENGTH) return 'Pick a password.'
  return `${words[missing]} more ${missing === 1 ? 'character' : 'characters'}, please.`
}
