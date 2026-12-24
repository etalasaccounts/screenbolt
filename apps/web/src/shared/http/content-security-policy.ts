/** Midtrans, the payment window. The second address is its test environment. */
const PAYMENT = "https://app.midtrans.com https://app.sandbox.midtrans.com";
const ANALYTICS = "https://cloud.umami.is https://api-gateway.umami.dev";
/** Icons load by name from the first address, and from the others when it is down. */
const ICONS = "https://api.iconify.design https://api.simplesvg.com https://api.unisvg.com";

const REPORT_PATH = "/api/csp-report";

/** Says which code a page may run and where it may load from. The nonce marks the inline scripts of one response as ours. */
export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://cloud.umami.is ${PAYMENT}`,
    // React and the video player set style attributes, which a nonce cannot allow.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    // Videos, covers and profile pictures live on the servers of several vendors.
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    `connect-src 'self' data: blob: ${ANALYTICS} ${ICONS}`,
    "worker-src 'self' blob:",
    `frame-src 'self' ${PAYMENT}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `report-uri ${REPORT_PATH}`,
  ].join("; ");
}
