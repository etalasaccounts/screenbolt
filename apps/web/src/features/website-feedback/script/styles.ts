/** The script lives in a shadow root, so these rules and the website's own never touch each other. */
export const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
.root { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; color: #090b0c; font: 400 15px/1.5 'Screenbolt Sans', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
.root > * { pointer-events: auto; }
h2, h3, p, ul { margin: 0; padding: 0; font-weight: 400; }
ul { list-style: none; }
svg { display: block; flex: none; }
.hidden-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
:focus { outline: none; }
:focus-visible { outline: 2px solid #1743d1; outline-offset: 2px; }
button { -webkit-tap-highlight-color: transparent; transition: background-color .15s, border-color .15s, color .15s, opacity .15s, scale .15s; }
@media (prefers-reduced-motion: no-preference) { button:active:not(:disabled) { scale: var(--press, .97); } }

.title { font: 400 36px/1.04 'Screenbolt Serif', Georgia, serif; letter-spacing: -.025em; overflow-wrap: anywhere; }
.text { margin-top: 10px; font-size: 16px; line-height: 1.45; color: #5f6162; }

.button { display: inline-flex; align-items: center; justify-content: center; gap: 9px; height: 44px; padding: 0 20px; border: 0; border-radius: 99px; background: #f4f5f5; color: #090b0c; font: inherit; line-height: 1; white-space: nowrap; cursor: pointer; }
.button:hover { opacity: .85; }
.button:disabled { background: #f4f5f5; color: #6b7378; cursor: default; opacity: 1; }
.button.big { height: 52px; width: 100%; font-size: 16px; }
.button.round { --press: .93; width: 44px; padding: 0; flex: none; }
.button.grow { flex: 1; }
.cobalt { background: #1743d1; color: #fff; }
.leaf { background: #a8e07c; }
.white { background: #fff; }
.plain { background: transparent; }
.danger { background: #b3261e; color: #fff; }
.danger-plain { background: transparent; color: #a3231b; }

.card { position: fixed; border-radius: 28px; background: #fff; box-shadow: 0 0 0 1px rgba(9,11,12,.06), 0 40px 80px -24px rgba(4,24,42,.6); }
.dialog { left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(400px, calc(100vw - 32px)); padding: 30px 24px 20px; text-align: center; }
.stack { display: flex; flex-direction: column; gap: 8px; margin-top: 24px; }
.row { display: flex; gap: 8px; }
.shade { position: fixed; inset: 0; background: rgba(4,24,42,.18); }

.tab { position: fixed; right: 0; top: 50%; display: flex; align-items: center; justify-content: center; width: 60px; height: 68px; margin-top: -34px; padding: 0; border: 0; border-radius: 20px 0 0 20px; background: #1743d1; color: #fff; box-shadow: 0 0 0 3px #fff, 0 18px 36px -8px rgba(4,24,42,.5); cursor: pointer; }
@media (hover: hover) { .tab:hover { background: #1238b4; } }
.badge { position: absolute; left: -10px; top: -10px; min-width: 28px; height: 28px; padding: 0 6px; border-radius: 99px; background: #a8e07c; color: #090b0c; box-shadow: 0 0 0 3px #fff; font-size: 15px; line-height: 28px; text-align: center; }
.hint { right: 84px; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 14px; max-width: calc(100vw - 100px); padding: 12px 12px 12px 24px; font-size: 17px; line-height: 1.35; }
.hint .text { margin-top: 2px; font-size: 15px; }
.hint .round-check { display: flex; align-items: center; justify-content: center; flex: none; width: 60px; height: 60px; margin-left: -8px; border-radius: 50%; background: #a8e07c; }
.hint.tall { display: block; width: 340px; padding: 20px; }
.hint.tall .row { margin-top: 16px; }

.frame { position: fixed; inset: 10px; border-radius: 26px; box-shadow: 0 0 0 2px rgba(255,255,255,.9), 0 0 0 60px #1743d1; pointer-events: none !important; }
.layer { position: fixed; inset: 0; cursor: crosshair; touch-action: pan-x pan-y; }
.layer.dragging { touch-action: none; }
.layer:focus-visible { outline-offset: -14px; }
.outline { position: fixed; border: 3px solid #a8e07c; border-radius: 20px; box-shadow: 0 0 0 1px rgba(9,11,12,.25); pointer-events: none !important; }
.tip { position: fixed; padding: 9px 15px; border-radius: 99px; background: #090b0c; color: #fff; font-size: 15px; line-height: 1.2; white-space: nowrap; pointer-events: none !important; }
.pin { position: fixed; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin: -44px 0 0; padding: 0; border: 0; border-radius: 50% 50% 50% 6px; background: #a8e07c; color: #090b0c; font: inherit; font-size: 17px; cursor: pointer; box-shadow: 0 0 0 3px #fff, 0 0 0 4px rgba(9,11,12,.22), 0 12px 24px -8px rgba(4,24,42,.5); }
.strokes { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none !important; }
.strokes path { fill: none; stroke: #a8e07c; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 1px rgba(9,11,12,.6)); }
.blurred { position: fixed; border-radius: 10px; background: rgba(207,230,248,.5); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); pointer-events: none !important; }
.blurred button { position: absolute; right: -14px; top: -14px; pointer-events: auto; box-shadow: 0 4px 12px rgba(4,24,42,.3); }

.tools { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); padding: 0 6px 6px; border-radius: 32px; background: #1743d1; color: #fff; box-shadow: 0 0 0 2px rgba(255,255,255,.9), 0 34px 70px -20px rgba(4,24,42,.6); white-space: nowrap; user-select: none; }
.tools-head { display: flex; align-items: center; gap: 12px; height: 44px; padding: 0 0 0 18px; line-height: 1; cursor: grab; touch-action: none; }
.tools-head .grow { flex: 1; }
.tools-head .button { color: #fff; }
.tools-row { display: flex; align-items: center; gap: 2px; padding: 7px; border-radius: 26px; background: #fff; color: #090b0c; }
.tool { display: inline-flex; align-items: center; gap: 9px; height: 48px; padding: 0 18px; border: 0; border-radius: 99px; background: transparent; color: inherit; font: inherit; font-size: 16px; line-height: 1; cursor: pointer; }
@media (hover: hover) { .tool:hover { background: #f4f5f5; } }
.tool[aria-pressed=true] { background: #cfe6f8; }
.tool[aria-pressed=true] svg { color: #1743d1; }
.line { width: 1px; height: 26px; margin: 0 6px; background: #d9dfe1; }
.tools-row .button { height: 48px; padding: 0 24px; font-size: 16px; }
.tools-head .review { display: none; height: 40px; padding: 0 16px; color: #090b0c; }

.write { width: 360px; padding: 12px; }
.write.pin-card { width: 340px; padding: 18px; font-size: 18px; line-height: 1.4; }
textarea, input { display: block; width: 100%; border: 2px solid transparent; border-radius: 18px; background: #f4f5f5; color: #090b0c; font: inherit; font-size: 18px; line-height: 1.4; transition: border-color .15s; }
@media (hover: hover) { textarea:hover, input:hover { border-color: #e6ebec; } }
textarea { height: 112px; padding: 12px 14px; resize: none; }
input { height: 54px; padding: 0 16px; font-size: 16px; }
::placeholder { color: #6b7378; opacity: 1; }
textarea:focus-visible, input:focus-visible { outline: none; border-color: #1743d1; }
.write .row { justify-content: flex-end; align-items: center; min-height: 46px; margin-top: 10px; gap: 4px; }
.notice { display: flex; gap: 11px; margin-top: 8px; padding: 14px 16px; border-radius: 20px; background: #cfe6f8; font-size: 15px; line-height: 1.4; }
.notice svg { color: #1743d1; }
.busy { display: inline-flex; align-items: center; justify-content: center; gap: 12px; min-height: 46px; padding: 0 12px; font-size: 16px; }
.busy::before { content: ''; width: 20px; height: 20px; border: 2px solid #d9dfe1; border-top-color: #1743d1; border-radius: 50%; animation: turn .8s linear infinite; }
@keyframes turn { to { transform: rotate(1turn); } }

.panel { right: 24px; top: 24px; bottom: 24px; width: 412px; display: flex; flex-direction: column; padding: 16px; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 4px 0 14px 8px; }
.panel-body { flex: 1; min-height: 0; overflow-y: auto; margin: 0 -4px; padding: 0 4px; }
.panel-foot { padding-top: 14px; }
.panel h3 { margin: 16px 8px 8px; font-size: 15px; line-height: 1.3; color: #5f6162; }
.panel ul { display: flex; flex-direction: column; gap: 8px; }
.item { display: flex; align-items: center; gap: 14px; width: 100%; padding: 10px 6px 10px 14px; border: 0; border-radius: 22px; background: #f4f5f5; color: inherit; font: inherit; font-size: 16px; line-height: 1.35; text-align: left; overflow-wrap: anywhere; }
.item p { flex: 1; min-width: 0; }
button.item { --press: .99; padding: 10px; cursor: pointer; }
button.item:hover { background: #e6ebec; }
.number { display: flex; align-items: center; justify-content: center; flex: none; width: 34px; height: 34px; border-radius: 50% 50% 50% 5px; background: #a8e07c; font-size: 15px; }
.shot { flex: none; width: 92px; height: 62px; border-radius: 14px; object-fit: cover; background: #dde3e7; }
.status { display: table; margin-top: 6px; padding: 3px 11px; border-radius: 99px; background: #fff; font-size: 13px; line-height: 1.35; }
.status.doing { background: #1743d1; color: #fff; }
.status.done { background: #a8e07c; }
.message { padding: 16px; border-radius: 22px; background: #f4f5f5; font-size: 17px; line-height: 1.4; overflow-wrap: anywhere; white-space: pre-wrap; }
.message.theirs { background: #cfe6f8; }
.message-head { display: flex; gap: 10px; margin-bottom: 8px; font-size: 15px; line-height: 1.3; }
.message-head span { margin-left: auto; font-size: 14px; color: #5f6162; }
.message.theirs .message-head span { color: inherit; }
.message a { display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; color: inherit; }
.message a svg { color: #1743d1; }
.answer { position: relative; margin-top: 10px; }
.answer input { padding-right: 60px; border-radius: 99px; }
.answer .button { position: absolute; right: 5px; top: 5px; }
.name-label { display: block; margin: 0 0 8px 6px; color: #5f6162; }
.small { margin: 10px 6px 12px; font-size: 14px; line-height: 1.4; color: #5f6162; }
.wrong { margin: 8px 6px 0; color: #a3231b; }
.empty { margin: auto 0; padding: 24px; text-align: center; }

@media (max-width: 640px) {
  .frame { inset: 6px; }
  .tools { left: 14px; right: 14px; bottom: 16px; transform: none !important; padding: 0 5px 5px; border-radius: 30px; }
  .tools-head { height: 52px; gap: 8px; padding-left: 16px; font-size: 16px; cursor: default; }
  .tools-head .review { display: inline-flex; }
  .tools-head .grip, .tools-row .button, .line { display: none; }
  .tools-row { padding: 5px; }
  .tool { flex: 1; flex-direction: column; justify-content: center; gap: 6px; height: 62px; padding: 0; border-radius: 20px; font-size: 14px; }
  .tool .long { display: none; }
  .tool svg { width: 21px; height: 21px; }
  .write, .write.pin-card { left: 14px !important; right: 14px; top: auto !important; bottom: 16px; width: auto; }
  .panel { inset: 8px; width: auto; }
  .hint { right: 72px; max-width: calc(100vw - 84px); font-size: 16px; }
  .hint.tall { width: 280px; }
  .tab { width: 52px; height: 60px; margin-top: -30px; }
}
@media (min-width: 641px) { .tool .short { display: none; } }
@media (prefers-reduced-motion: reduce) { .busy::before { animation-duration: 4s; } }
`
