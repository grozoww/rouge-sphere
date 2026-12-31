/** Fullscreen of the whole page. Browsers only allow it right after a key, a click or a tap. */
type Lockable = { lock(what: unknown): Promise<void> };

/** iPhones have no fullscreen for pages. */
export const canFullscreen = () => document.fullscreenEnabled === true;
export const isFullscreen = () => !!document.fullscreenElement;

/** True while the player leaves on purpose, so the game does not pause. */
let leaving = false;

/** Returns false when the browser refused. */
export async function setFullscreen(on: boolean): Promise<boolean> {
  try {
    if (on === isFullscreen()) return true;
    if (!on) { leaving = true; await document.exitFullscreen(); return true; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch { leaving = false; return false; }
  // Esc stays the pause key where the browser allows it; holding it leaves fullscreen
  void (navigator as { keyboard?: Lockable }).keyboard?.lock?.(['Escape']).catch(() => {});
  return true;
}
/** Phones: fullscreen on its side. Where that is not possible, the game works in any shape. */
export async function goLandscape() {
  if (canFullscreen()) await setFullscreen(true);
  try { await (screen.orientation as unknown as Lockable).lock('landscape'); } catch { /* not supported or refused */ }
}

/** `change`: fullscreen went on or off. `lost`: the browser took it away, for example with its own Esc. */
export function watchFullscreen(change: () => void, lost: () => void) {
  document.addEventListener('fullscreenchange', () => {
    if (!isFullscreen() && !leaving) lost();
    leaving = false;
    change();
  });
}
