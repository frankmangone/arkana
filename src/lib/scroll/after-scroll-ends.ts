/** For browsers that cannot tell when a scroll ends. */
const SETTLE_FALLBACK_MS = 1000;
const USER_INPUT_EVENTS = ["wheel", "touchstart", "keydown"] as const;

/**
 * Runs `correct` once the scroll in progress ends, unless the reader takes
 * over the scrolling first. Returns a function that cancels it.
 */
export function afterScrollEnds(correct: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    clearTimeout(timer);
    window.removeEventListener("scrollend", settle);
    for (const event of USER_INPUT_EVENTS) {
      window.removeEventListener(event, cancel);
    }
  };
  function settle() {
    cancel();
    correct();
  }

  for (const event of USER_INPUT_EVENTS) {
    window.addEventListener(event, cancel, { passive: true });
  }
  if ("onscrollend" in window) {
    window.addEventListener("scrollend", settle);
  } else {
    timer = setTimeout(settle, SETTLE_FALLBACK_MS);
  }
  return cancel;
}
