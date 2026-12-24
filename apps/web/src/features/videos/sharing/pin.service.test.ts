import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ rows: [] as { videoId: string; visitor: string; attemptId: string }[] }));
vi.mock("#/features/videos/videos.queries.server", () => ({ getVideo: vi.fn(), updateVideoPin: vi.fn() }));
vi.mock("./pin-attempts.queries.server", () => ({
  addPinAttempt: async (videoId: string, visitor: string, attemptId: string) => {
    store.rows.push({ videoId, visitor, attemptId });
    return store.rows.filter((row) => row.videoId === videoId).map((row) => row.visitor);
  },
  removePinAttempt: async (_videoId: string, _visitor: string, attemptId: string) => {
    store.rows = store.rows.filter((row) => row.attemptId !== attemptId);
  },
}));

import { PinService } from "./pin.service";

const video = { id: "v-1", pin: "123456" };

async function guessWrong(times: number, address: (index: number) => string) {
  for (let index = 0; index < times; index++) {
    expect(await PinService.isCorrectPin(video, "000000", address(index))).toBe(false);
  }
}

describe("PinService.isCorrectPin", () => {
  beforeEach(() => {
    store.rows = [];
  });

  it("stops a visitor after 10 wrong attempts, even with the right PIN", async () => {
    await guessWrong(10, () => "1.1.1.1");
    await expect(PinService.isCorrectPin(video, video.pin, "1.1.1.1")).rejects.toMatchObject({ status: 429 });
  });

  it("still lets other visitors in", async () => {
    await guessWrong(10, () => "1.1.1.1");
    expect(await PinService.isCorrectPin(video, video.pin, "2.2.2.2")).toBe(true);
  });

  it("stops guesses from many addresses", async () => {
    await guessWrong(100, (index) => `10.0.0.${index}`);
    await expect(PinService.isCorrectPin(video, "000000", "3.3.3.3")).rejects.toMatchObject({ status: 429 });
  });

  it("does not count a correct PIN", async () => {
    for (let index = 0; index < 20; index++) expect(await PinService.isCorrectPin(video, video.pin, "1.1.1.1")).toBe(true);
    expect(store.rows).toHaveLength(0);
  });
});
