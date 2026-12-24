import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { withPublicUrl } from "#/shared/http/public-request";

export default createServerEntry({
  fetch: (request) => handler.fetch(withPublicUrl(request)),
});
