/**
 * Copy text to the clipboard. The async Clipboard API is missing on plain-http addresses
 * (e.g. a LAN IP) and often blocked inside in-app browsers (Zalo, Messenger…); there the old
 * execCommand('copy') path still works. Returns whether the text actually reached the clipboard.
 */
export async function copyText(text: string): Promise<boolean> {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // blocked by permissions policy: fall back below
    }
  }
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  const active = document.activeElement as HTMLElement | null;
  // Put the helper inside an open dialog, otherwise its focus trap steals the selection.
  const host = active?.closest<HTMLElement>('[role="dialog"]') ?? document.body;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  Object.assign(ta.style, { position: 'fixed', top: '0', left: '0', opacity: '0', pointerEvents: 'none' });
  host.appendChild(ta);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, text.length); // iOS ignores select() alone
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  active?.focus?.();
  return ok;
}
