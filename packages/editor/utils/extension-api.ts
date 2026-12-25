/** The part of the extension API that these screens call. The web app has its own version of it. */
declare const chrome: {
  runtime: { sendMessage: (message: Message) => Promise<unknown> }
}

interface Message {
  type: string
  [key: string]: unknown
}

export function sendMessage<Answer>(message: Message): Promise<Answer | undefined> {
  return chrome.runtime.sendMessage(message) as Promise<Answer | undefined>
}
