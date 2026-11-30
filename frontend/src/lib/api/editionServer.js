import { connection } from "next/server";

import { EDITION_PATH } from "./editionPath";

/** The page waits for this read, so an API that hangs holds it up no longer than this. */
const TIMEOUT_MS = 1000;

/**
 * Reads the edition on the server, for a page whose first HTML depends on it: the sign-in page's
 * Google button, or which page `/signup` is. Hand the answer to `EditionProvider`.
 *
 * The address is `ORBIK_API_URL`, read when the server runs, so one build serves any install; else
 * the API's public origin, when the build names one. With neither, or when the API does not answer,
 * this is null and the browser reads the edition itself. It is never cached: `setupRequired`
 * changes the moment an install is claimed.
 */
export async function readEdition() {
  // Rendered per request: at build time there is no API to ask. Outside the try, because Next
  // stops a prerender by throwing from it.
  await connection();
  const origin = process.env.ORBIK_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!origin) return null;
  try {
    const response = await fetch(new URL(EDITION_PATH, origin), {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const edition = await response.json();
    return Array.isArray(edition?.features) ? edition : null;
  } catch {
    return null;
  }
}
