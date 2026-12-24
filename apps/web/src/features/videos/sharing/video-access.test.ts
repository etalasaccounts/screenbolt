import { beforeEach, describe, expect, it, vi } from "vitest";

import { canOpenVideo, pinCookieName, pinCookieValue } from "./video-access";

const video = { id: "v-1", userId: "owner", pin: "123456", pinEnabled: true };
const noCookie = () => undefined;
const cookie = (value: string, name = pinCookieName(video.id)) => (asked: string) => (asked === name ? value : undefined);

describe("canOpenVideo", () => {
  beforeEach(() => vi.stubEnv("AUTH_SECRET", "test-secret"));

  it("lets everyone open a video without a PIN", () => {
    expect(canOpenVideo({ ...video, pinEnabled: false, pin: null }, undefined, noCookie)).toBe(true);
  });

  it("stops visitors and other accounts that did not enter the PIN", () => {
    expect(canOpenVideo(video, undefined, noCookie)).toBe(false);
    expect(canOpenVideo(video, "someone", noCookie)).toBe(false);
    expect(canOpenVideo(video, undefined, cookie("1"))).toBe(false);
    expect(canOpenVideo(video, undefined, cookie(video.pin))).toBe(false);
  });

  it("lets the owner in without the PIN", () => {
    expect(canOpenVideo(video, "owner", noCookie)).toBe(true);
  });

  it("lets a visitor in after the PIN, until the PIN changes", () => {
    const readCookie = cookie(pinCookieValue(video));
    expect(canOpenVideo(video, undefined, readCookie)).toBe(true);
    expect(canOpenVideo({ ...video, pin: "654321" }, undefined, readCookie)).toBe(false);
  });

  it("does not accept the cookie of another video", () => {
    const other = { ...video, id: "v-2" };
    expect(canOpenVideo(other, undefined, cookie(pinCookieValue(video), pinCookieName("v-2")))).toBe(false);
  });
});
