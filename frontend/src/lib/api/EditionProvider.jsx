"use client";

import { SWRConfig } from "swr";

import { EDITION_PATH } from "./editionPath";

/**
 * Gives `useEdition` under it the edition the server read (`readEdition`), from the first render on
 * the server and in the browser, which then does not ask for it again. With null, `useEdition`
 * reads it in the browser as everywhere else.
 */
export function EditionProvider({ edition, children }) {
  return <SWRConfig value={{ fallback: edition ? { [EDITION_PATH]: edition } : {} }}>{children}</SWRConfig>;
}
