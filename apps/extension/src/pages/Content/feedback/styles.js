/** The styles of the pointing mode, for its own shadow root. */
export const styles = `
:host { color-scheme: light; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.cover { position: fixed; inset: 0; cursor: crosshair; }
.outline { position: fixed; box-sizing: content-box; border: 3px solid #a8e07c; border-radius: 12px; pointer-events: none; }
.bar { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; align-items: center; gap: 16px; max-width: calc(100vw - 32px); padding: 8px 8px 8px 24px; border-radius: 99px; background: #090b0c; color: #fff; box-shadow: 0 20px 40px -16px rgba(4,24,42,.5); }
.bar, .card, .card textarea, button { font: 400 16px/1.4 "Inter Tight", system-ui, sans-serif; }
button { height: 44px; padding: 0 20px; border: 0; border-radius: 99px; background: #f4f5f5; color: #090b0c; line-height: 1; white-space: nowrap; cursor: pointer; }
button:hover { background: #e6ebec; }
button.white { background: #fff; }
button.blue { background: #1743d1; color: #fff; }
button.blue:hover { background: #1238b4; }
button:disabled { opacity: .6; cursor: default; }
button:focus-visible { outline: 2px solid #1743d1; outline-offset: 2px; }
.pin { position: fixed; width: 40px; height: 40px; margin-top: -40px; border-radius: 50% 50% 50% 6px; background: #a8e07c; box-shadow: 0 0 0 3px #fff, 0 12px 24px -8px rgba(4,24,42,.5); pointer-events: none; }
.card { position: fixed; width: 340px; max-width: calc(100vw - 24px); padding: 14px; border-radius: 28px; background: #fff; color: #090b0c; box-shadow: 0 30px 60px -20px rgba(4,30,60,.45), 0 0 0 1px rgba(9,11,12,.05); }
.card textarea { display: block; width: 100%; padding: 14px 16px; border: 2px solid transparent; border-radius: 18px; background: #f4f5f5; color: inherit; font-size: 17px; resize: none; outline: none; }
.card textarea:focus { border-color: #1743d1; }
.problem { margin: 10px 6px 0; color: #a3231b; font-size: 15px; }
.row { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
`;
