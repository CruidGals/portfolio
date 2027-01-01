const KEY = "portfolio.gridfall.v1";

let best: number | null = null;
const listeners = new Set<() => void>();

/** Reads the saved score. Anything missing or malformed counts as none. */
function load() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const score = (saved as { best?: unknown } | null)?.best;
    return Number.isSafeInteger(score) && Number(score) > 0 ? Number(score) : 0;
  } catch {
    return 0;
  }
}

export const highScore = {
  /** The best score so far, or 0 if there is none. */
  get() {
    best ??= load();
    return best;
  },

  /** Saves a score if it is a new best, and says whether it was. */
  record(score: number) {
    // Another tab may have set a better one since this page loaded.
    const previous = Math.max(this.get(), load());
    best = Math.max(previous, score);
    const isNew = score > previous;
    if (isNew) {
      try {
        localStorage.setItem(KEY, JSON.stringify({ best }));
      } catch {
        // Without storage, the score lasts until the page reloads.
      }
    }
    for (const listener of listeners) listener();
    return isNew;
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
