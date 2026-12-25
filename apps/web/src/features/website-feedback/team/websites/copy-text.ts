import { toast } from 'sonner'

/** `what` is the start of the message, such as "Code". */
export async function copyText(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error('Couldn’t copy that')
  }
}
