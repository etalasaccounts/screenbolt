// The browser slows down the timers of a page in the background, but not those of a worker.
// Recording another tab always puts our page in the background.
setInterval(() => postMessage(null), 1000 / 30)
