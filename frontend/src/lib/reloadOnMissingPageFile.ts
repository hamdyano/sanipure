const LAST_RELOAD_KEY = "pageFileReloadAt";
const RETRY_AFTER_MS = 60_000;

// Every deploy gives the page files new names, so a tab opened before a deploy
// can ask for one that no longer exists. Reloading picks up the new names. At
// most once a minute, so a file that really can't be loaded (no connection)
// shows PageErrorBoundary's message instead of reloading forever.
export const reloadOnMissingPageFile = () => {
  window.addEventListener("vite:preloadError", () => {
    try {
      const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_KEY));
      if (Date.now() - lastReload < RETRY_AFTER_MS) return;
      sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
    } catch {
      // Storage is blocked, so a repeat couldn't be detected: don't reload.
      return;
    }
    window.location.reload();
  });
};
