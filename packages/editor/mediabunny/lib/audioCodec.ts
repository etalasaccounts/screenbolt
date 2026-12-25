import { type AudioCodec, canEncodeAudio } from "mediabunny";

/** AAC plays everywhere, but Chrome on Linux and Firefox cannot make it. They can make Opus. */
export async function audioCodecForMp4(): Promise<AudioCodec> {
  return (await canEncodeAudio("aac")) ? "aac" : "opus";
}
