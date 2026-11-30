"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/** False in the server's HTML and while it hydrates; true once this page's handlers are attached. */
export function useHydrated() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}
