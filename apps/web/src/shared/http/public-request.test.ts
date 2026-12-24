import { describe, expect, it } from "vitest";

import { withPublicUrl } from "./public-request";

describe("withPublicUrl", () => {
  it("uses the address from before the proxy", () => {
    const request = new Request("http://internal:8080/api/auth/google?x=1", {
      headers: { "x-forwarded-proto": "https", "x-forwarded-host": "screenbolt.com" },
    });
    expect(withPublicUrl(request).url).toBe("https://screenbolt.com/api/auth/google?x=1");
  });

  it("keeps the method, headers and body", async () => {
    const request = new Request("http://screenbolt.com/api/upload", {
      method: "POST",
      headers: { "x-forwarded-proto": "https", authorization: "Bearer token" },
      body: "content",
    });
    const result = withPublicUrl(request);
    expect(result.method).toBe("POST");
    expect(result.headers.get("authorization")).toBe("Bearer token");
    expect(await result.text()).toBe("content");
  });

  it("returns the same request without a proxy", () => {
    const request = new Request("http://localhost:3000/home");
    expect(withPublicUrl(request)).toBe(request);
  });
});
