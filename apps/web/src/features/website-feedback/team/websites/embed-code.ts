/** The line of code for the client's website. `origin` is our own address. */
export function makeEmbedCode(origin: string, code: string): string {
  return `<script async src="${origin}/feedback.js" data-site="${code}"></script>`
}

/** Switches the button on for the person who opens it. */
export function makeClientLink(host: string): string {
  return `https://${host}/?feedback=on`
}

/** For the person who looks after the website, who has never heard of Screenbolt. */
export function makeInstructions(origin: string, website: { code: string; host: string }): string {
  return `Hi! Please add this line to ${website.host}. It shows a button for leaving feedback on the page.

${makeEmbedCode(origin, website.code)}

1. Paste it before </head> on every page.
2. Publish the website, and empty its cache if it has one.
3. Open the website once. The button is in the corner at the bottom.

If the website has a Content-Security-Policy, allow this address:
${makeSecurityRules(origin)}
`
}

/** What a website with a Content-Security-Policy must allow. */
export function makeSecurityRules(origin: string): string {
  return ['script-src', 'connect-src', 'font-src'].map((rule) => `${rule} ${origin}`).join('\n')
}
