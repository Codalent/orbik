"use client";

import { extensionApi, useExtensionSlots } from "@/lib/extensions/slots";

/**
 * The foot of the sign-in and signup pages: what a deployment's extension puts there (the
 * `authFooter` slot), such as links to its terms. Nothing on an install without one.
 */
export function AuthFooter() {
  const { authFooter } = useExtensionSlots();
  if (!authFooter) return null;
  const { Component } = authFooter;
  return <footer className="pb-6 text-center text-xs text-orb-muted"><Component api={extensionApi} /></footer>;
}
