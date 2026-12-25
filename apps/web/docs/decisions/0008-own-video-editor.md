# 0008: Our own video editor for the web app

Status: accepted. Date: 2026-12-25.

## Context

The web app edits recordings with `packages/editor`. That code comes from Screenity, which is GPLv3. The web app is not under the GPL.

## Decision

`src/features/recording/editing` is a new editor for the web app. It was written from a description of what the current editor does for a person, the approved design, and tests of finished videos. Its author did not open `packages/editor`, `apps/extension` or Screenity.

- It keeps a list of changes, and makes the video once, when the person saves. The preview plays the recording and skips what was cut.
- [Mediabunny](https://mediabunny.dev) (MPL-2.0) reads and writes the files. [gif.js](https://github.com/jnordberg/gif.js) (MIT) makes GIFs. The app had both already.
- It opens for a page with `?editor=new` in its address. The current editor stays the default until the new one is accepted.

Measured in Chromium on 4 processor cores without a graphics card, with one minute of 1280 by 720, for an edit and saving together:

| Edit                | Current editor                              | New editor   |
| ------------------- | ------------------------------------------- | ------------ |
| Cut out ten seconds | 12.7 to 14.9 s                              | 12.3 s       |
| Crop                | about 20 s                                  | 16.9 s       |
| Mute ten seconds    | 11.4 to 16.0 s                              | 2.3 s        |
| Trim to ten seconds | about 0.7 s, starts up to seconds too early | 3.3 s, exact |

## Rejected options

- **Splitting the current code into smaller files.** It stays the same code under the same license.
- **Making a new video after every edit.** The person waits each time, and each time costs quality.

## Consequences

- An edit shows at once. The wait moves to saving.
- The finished video is made in memory, so a recording of more than an hour gets a warning first.
- `packages/editor` stays for the extension, whose code is public under the GPL.
- Two editors exist in the web app until the switch.

## Reconsider when

The new editor is accepted. Then make it the default, and delete `src/features/recording/editor`, `src/routes/record/editor-frame.tsx` and the settings for `packages/editor` in the same change.
