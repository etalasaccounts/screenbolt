import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  fetchPlanLimits,
  remainingRecordingMs,
} from "../../src/pages/Background/recording/recordingLimits.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const answerWith = (status, body) => {
  globalThis.fetch = async () => Response.json(body, { status });
};

test("keeps no limit as no limit, so Business can record on", async () => {
  answerWith(200, { success: true, data: { limits: { maxDurationSeconds: null } } });
  assert.deepEqual(await fetchPlanLimits("sbt_x"), { maxDurationSeconds: null, fullEditing: true });
});

test("uses the free limit when the browser is not connected", async () => {
  assert.deepEqual(await fetchPlanLimits(null), { maxDurationSeconds: 300, fullEditing: false });
});

test("reports nothing when the server fails, so the last known limits stay", async () => {
  answerWith(500, {});
  assert.equal(await fetchPlanLimits("sbt_x"), null);
});

test("does not count paused time", () => {
  const state = {
    planLimits: { maxDurationSeconds: 300 },
    recordingStartTime: 1_000,
    totalPausedMs: 60_000,
    paused: true,
    pausedAt: 201_000,
  };
  // 260 s passed, of which 60 s and then 60 s were paused.
  assert.equal(remainingRecordingMs(state, 261_000), 300_000 - 1_500 - 140_000);
});

test("stops before the limit that the server enforces", () => {
  const state = { planLimits: { maxDurationSeconds: 300 }, recordingStartTime: 1 };
  assert.ok(remainingRecordingMs(state, 299_000) <= 0);
});

test("has no end without a limit or a start", () => {
  const unlimited = { planLimits: { maxDurationSeconds: null }, recordingStartTime: 1 };
  assert.equal(remainingRecordingMs(unlimited, 9e9), Infinity);
  assert.equal(remainingRecordingMs({ recordingStartTime: 0 }, 9e9), Infinity);
});
