// The mode in which a click on the page places a comment instead of doing what
// the page does. It lives in its own shadow root, apart from the popup, so the
// page's styles can't reach it and it stays while the popup is closed.
import { styles } from "./styles";

const t = (key, ...values) => chrome.i18n.getMessage(key, values);

const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};

/** Two frames later the screen shows the last change. */
const nextPaint = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );

const readBrowser = () => {
  const [, version] = /Chrome\/(\d+)/.exec(navigator.userAgent) || [];
  return version ? `Chrome ${version}` : "Chrome";
};

const clamp = (value, max) => Math.min(Math.max(value, 12), Math.max(12, max));

let stopCurrent = null;

/** @param {{ id: string, name: string }} website */
export const startPointing = (website) => {
  stopCurrent?.();

  const host = make("div", { id: "screenbolt-feedback" });
  // Inline and important, because a page can style every div.
  host.style.cssText =
    "all: initial !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important;";
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  root.adoptedStyleSheets = [sheet];

  const cover = make("div", { className: "cover" });
  const outline = make("div", { className: "outline", hidden: true });
  const status = make("span", { role: "status" }, t("feedbackPointHint"));
  const done = make("button", { type: "button", className: "white" }, t("feedbackDone"));
  const bar = make("div", { className: "bar" }, status, done);
  root.append(cover, outline, bar);
  document.documentElement.append(host);

  let card = null;

  const stop = () => {
    host.remove();
    document.removeEventListener("keydown", onKey, true);
    if (stopCurrent === stop) stopCurrent = null;
  };
  stopCurrent = stop;

  /** What the page has under the mouse, looking through our own cover. */
  const elementAt = (x, y) => {
    host.style.setProperty("pointer-events", "none", "important");
    cover.style.pointerEvents = "none";
    const element = document.elementFromPoint(x, y);
    cover.style.pointerEvents = "";
    host.style.removeProperty("pointer-events");
    return element;
  };

  const closeCard = () => {
    card?.remove();
    card = null;
    outline.hidden = true;
  };

  const place = async (x, y) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    // The picture must show the page, not our own buttons.
    host.style.setProperty("visibility", "hidden", "important");
    await nextPaint();
    const screenshot = await chrome.runtime
      .sendMessage({ type: "feedback-capture" })
      .catch(() => null);
    host.style.removeProperty("visibility");

    const comment = {
      // The same for every attempt, so that trying again never sends it twice.
      id: makeId(),
      websiteId: website.id,
      pageUrl: location.href,
      pageTitle: document.title.slice(0, 200),
      selector: null,
      pinX: x / width,
      pinY: y / height,
      browser: readBrowser(),
      screenWidth: width,
      screenHeight: height,
    };
    openCard({ x, y, comment, screenshot });
  };

  const openCard = ({ x, y, comment, screenshot }) => {
    const pin = make("div", { className: "pin" });
    pin.style.cssText = `left:${x}px;top:${y}px`;
    const words = make("textarea", {
      rows: 3,
      maxLength: 5000,
      placeholder: t("feedbackPlaceholder"),
      ariaLabel: t("feedbackPlaceholder"),
    });
    const problem = make("p", { className: "problem", hidden: true });
    problem.setAttribute("role", "alert");
    const cancel = make("button", { type: "button" }, t("feedbackCancel"));
    const send = make("button", { type: "submit", className: "blue" }, t("feedbackSend"));
    const form = make(
      "form",
      { className: "card" },
      words,
      problem,
      make("div", { className: "row" }, cancel, send),
    );
    form.style.left = `${clamp(x + 16, window.innerWidth - 340 - 12)}px`;
    form.style.top = `${clamp(y + 12, window.innerHeight - 230)}px`;
    card = make("div", {}, pin, form);
    root.append(card);
    words.focus();

    cancel.addEventListener("click", closeCard);
    words.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = words.value.trim();
      if (!body || send.disabled) return;
      send.disabled = true;
      send.textContent = t("feedbackSending");
      problem.hidden = true;
      const answer = await chrome.runtime
        .sendMessage({
          type: "feedback-send",
          comment: { ...comment, body },
          screenshot,
        })
        .catch(() => null);
      if (answer?.ok) {
        closeCard();
        status.textContent = t("feedbackSent");
        return;
      }
      send.disabled = false;
      send.textContent = t("feedbackSend");
      problem.textContent = answer?.message || t("feedbackNotSent");
      problem.hidden = false;
    });
  };

  const onKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (card) closeCard();
      else stop();
    }
  };
  // Shortcuts of the page must not react to what someone types here.
  for (const type of ["keydown", "keypress", "keyup"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }

  cover.addEventListener("mousemove", ({ clientX, clientY }) => {
    if (card) return;
    const box = elementAt(clientX, clientY)?.getBoundingClientRect();
    outline.hidden = !box;
    if (box) {
      outline.style.cssText = `left:${box.left - 4}px;top:${box.top - 4}px;width:${box.width}px;height:${box.height}px`;
    }
  });
  let isPlacing = false;
  cover.addEventListener("click", async ({ clientX, clientY }) => {
    // Words that are not sent yet must not disappear with a stray click.
    if (card || isPlacing) return;
    isPlacing = true;
    await place(clientX, clientY);
    isPlacing = false;
  });
  done.addEventListener("click", stop);
  document.addEventListener("keydown", onKey, true);
};

/** A website without https has no crypto.randomUUID. */
const makeId = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
