import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  callWebApp,
  sendComment,
} from "../../src/pages/Background/feedback/feedbackClient.js";
import { findWebsite } from "../../src/pages/Content/feedback/findWebsite.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const connection = { baseUrl: "https://app.test", token: "sbt_x" };

const account = {
  workspaceId: "acme",
  workspaces: [
    { id: "acme", name: "Acme Studio" },
    { id: "dana", name: "Dana’s workspace" },
  ],
  websites: [
    { id: "1", workspaceId: "dana", name: "Harbor", hosts: ["harbor.com"] },
    { id: "2", workspaceId: "acme", name: "Harbor", hosts: ["www.harbor.com"] },
    { id: "3", workspaceId: "dana", name: "Tidewater", hosts: ["a.com", "tide.com"] },
  ],
};

test("prefers the website of the workspace that this browser saves to", () => {
  const found = findWebsite(account, "harbor.com");
  assert.equal(found.website.id, "2");
  assert.equal(found.isHere, true);
});

test("says which other workspace has the website", () => {
  const found = findWebsite(account, "www.tide.com");
  assert.equal(found.workspace.name, "Dana’s workspace");
  assert.equal(found.isHere, false);
  assert.equal(findWebsite(account, "staging.tide.com"), null);
});

test("tells a removed browser from a bad connection and a refusal", async () => {
  const answer = (status, body) => {
    globalThis.fetch = async () => Response.json(body, { status });
    return callWebApp(connection, "/api/websites");
  };
  assert.equal((await callWebApp({ baseUrl: "", token: null }, "/")).reason, "disconnected");
  assert.equal((await answer(401, {})).reason, "disconnected");
  assert.equal((await answer(502, {})).reason, "offline");
  assert.deepEqual(await answer(400, { success: false, error: { message: "No" } }), {
    ok: false,
    reason: "refused",
    message: "No",
  });
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  assert.equal((await callWebApp(connection, "/")).reason, "offline");
});

test("sends a comment with its picture, and with the token instead of cookies", async () => {
  let request;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith("data:")) return realFetch(url);
    request = { url, ...init };
    return Response.json({ success: true, data: { id: "c1" } }, { status: 201 });
  };
  const sent = await sendComment(connection, {
    comment: { id: "c1", body: "Hi" },
    screenshot: "data:image/jpeg;base64,/9j/",
  });
  assert.equal(sent.ok, true);
  assert.equal(request.url, "https://app.test/api/feedback-comments");
  assert.equal(request.credentials, "omit");
  assert.equal(request.headers.Authorization, "Bearer sbt_x");
  assert.deepEqual(JSON.parse(request.body.get("comment")), { id: "c1", body: "Hi" });
  assert.equal(request.body.get("screenshot").type, "image/jpeg");
});
