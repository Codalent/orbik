/**
 * Whether this browser was signed in when it last knew, so the sign-in pages can be drawn before
 * the session is read: the form at once for a guest, and never for a moment to someone signed in,
 * who is about to be sent on. Only a hint about what to draw first, never a check: the session
 * decides everything. Kept in localStorage, because the session cookie cannot say it (it is
 * HttpOnly, and a guest has one too).
 *
 * This file is plain JavaScript so the root layout, a server component, can inline the script.
 */
const STORAGE_KEY = "orbik-signed-in";

/** On <html> while the hint says signed in; `GuestOnlyRoute`'s classes name it too. */
const ATTRIBUTE = "data-signed-in";

/** Runs in <head> before anything is painted, as THEME_SCRIPT does. */
export const SIGNED_IN_HINT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})==="1")document.documentElement.setAttribute(${JSON.stringify(ATTRIBUTE)},"")}catch(e){}})()`;

/** Keeps the hint in step with the session, once it is known. */
export function recordSignedIn(signedIn) {
  if (!signedIn) document.documentElement.removeAttribute(ATTRIBUTE);
  try {
    if (signedIn) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private windows can refuse storage: someone signed in may then see the form for a moment.
  }
}
