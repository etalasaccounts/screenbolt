import assert from "node:assert/strict";
import { createServer } from "node:http";
import { afterEach, beforeEach, test } from "node:test";
import {
  PART_BYTES,
  sendVideo,
} from "../../src/pages/Background/upload/sendVideo.js";

let server;
let baseUrl;
let requests;
let answer;

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
};

beforeEach(async () => {
  requests = [];
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const request = {
      method: req.method,
      path: url.pathname,
      query: url.searchParams,
      token: req.headers.authorization,
      body: await readBody(req),
    };
    requests.push(request);
    const [status, body] = answer(request);
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterEach(() => server.close());

const send = (size) =>
  sendVideo({
    baseUrl,
    token: "sbt_test",
    file: new Blob([Buffer.alloc(size, 7)], { type: "video/mp4" }),
    fileName: "Demo.mp4",
    title: "Demo",
    durationSeconds: 42,
    retryDelayMs: 1,
  });

const session = { uploadId: "u1", key: "k1", pathname: "videos/a.mp4" };
const acceptParts = ({ method, path, query }) => {
  if (path === "/api/upload/init") return [201, { success: true, data: session }];
  if (path === "/api/upload/complete")
    return [200, { success: true, data: { url: "https://cdn/a.mp4", video: { id: "v1" } } }];
  if (method === "DELETE") return [200, { success: true, data: { aborted: true } }];
  const partNumber = Number(query.get("partNumber"));
  return [200, { success: true, data: { part: { etag: `e${partNumber}`, partNumber } } }];
};

test("sends a small video in one request, with its length", async () => {
  answer = () => [201, { success: true, url: "https://cdn/a.mp4", video: { id: "v1" } }];
  const result = await send(10);
  assert.equal(result.video.id, "v1");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].path, "/api/upload");
  assert.equal(requests[0].token, "Bearer sbt_test");
  assert.match(requests[0].body.toString(), /name="duration"\r\n\r\n42/);
});

test("sends a large video in parts under the limit of the host", async () => {
  answer = acceptParts;
  const size = PART_BYTES * 2 + 5;
  const result = await send(size);
  assert.equal(result.url, "https://cdn/a.mp4");

  const parts = requests.filter((r) => r.path === "/api/upload/part");
  assert.equal(parts.length, 3);
  assert.equal(parts.reduce((sum, part) => sum + part.body.length, 0), size);
  assert.ok(parts.every((part) => part.body.length <= 4.5 * 1024 * 1024));

  const complete = JSON.parse(requests.at(-1).body.toString());
  assert.equal(complete.duration, 42);
  assert.deepEqual(complete.parts.map((part) => part.partNumber), [1, 2, 3]);
});

test("tries a part again after a server error", async () => {
  let failures = 2;
  answer = (request) => {
    if (request.query.get("partNumber") === "2" && failures > 0) {
      failures -= 1;
      return [502, {}];
    }
    return acceptParts(request);
  };
  assert.equal((await send(PART_BYTES + 1)).video.id, "v1");
});

test("reports a plan limit in the words of the server, without a retry", async () => {
  answer = () => [
    400,
    { success: false, error: { message: "Free plan allows 15 videos.", code: "VALIDATION_ERROR" } },
  ];
  await assert.rejects(send(PART_BYTES + 1), {
    status: 400,
    message: "Free plan allows 15 videos.",
  });
  assert.equal(requests.length, 1);
});

test("removes the parts that arrived when the upload fails", async () => {
  answer = (request) =>
    request.path === "/api/upload/complete" ? [400, { error: "No" }] : acceptParts(request);
  await assert.rejects(send(PART_BYTES + 1), { status: 400 });
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(requests.at(-1).method, "DELETE");
});
