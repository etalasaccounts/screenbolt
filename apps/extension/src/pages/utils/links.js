import { WEB_APP_URL } from "../Background/webApp/config";
import { buildSupportContext } from "./buildSupportContext";

export const HOME_URL = WEB_APP_URL;
export const HELP_URL = `${WEB_APP_URL}/#faq`;
export const PRICING_URL = `${WEB_APP_URL}/#pricing`;
// The GPL asks us to show people the license, the origin and the source code.
export const SOURCE_URL =
  "https://github.com/etalasaccounts/screenbolt/tree/main/apps/extension#license-and-origin";
// There are no help pages of our own yet, and Chrome's page covers this one.
export const PERMISSIONS_HELP_URL =
  "https://support.google.com/chrome/answer/2693767";

const SUPPORT_EMAIL = "support@screenbolt.com";
const SHARED_DETAILS = ["v", "br", "os", "recType", "errCode", "lastErr", "supportCode"];

/**
 * Opens an email to support in the person's own mail app. They see every
 * technical detail in it before they send it.
 */
export const supportEmailUrl = async (subject, options = {}) => {
  const context = await buildSupportContext({
    includeRecordingState: true,
    ...options,
  });
  const details = SHARED_DETAILS.filter((key) => context[key])
    .map((key) => `${key}: ${context[key]}`)
    .join("\n");
  const body = `\n\n---\n${details}`;
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
