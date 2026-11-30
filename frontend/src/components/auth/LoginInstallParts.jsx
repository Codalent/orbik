"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useEdition } from "@/lib/api/edition";
import { useExtensionSlots } from "@/lib/extensions/slots";
import { AUTH_LINK } from "./AuthFrame";
import { AuthDivider, GoogleSignInButton, googleSignInOffered } from "./GoogleSignIn";

/*
 * The parts of the sign-in page that depend on the install: its edition, and what its extensions
 * add. Client components because the extension slots are.
 */

/** Whether a deployment adds a way to make an account; everywhere else, people ask. */
function useSignupOpen() {
  const { signupPage } = useExtensionSlots();
  return signupPage().status === "ready";
}

/** The line under the title. */
export function LoginDescription() {
  return useSignupOpen() ? "Use your Orbik account." : "Use the Orbik account you were given or invited to.";
}

/** Continue with Google, where the install offers it. */
export function LoginGoogle() {
  const { edition } = useEdition();
  return googleSignInOffered(edition) ? <><GoogleSignInButton /><AuthDivider /></> : null;
}

/** How somebody without an account gets one. */
export function LoginSignupPrompt() {
  const { edition } = useEdition();
  const signupOpen = useSignupOpen();
  if (signupOpen) return <Link href="/signup" className={AUTH_LINK}>Create one</Link>;
  if (edition?.accessRequests === false) return "Ask someone here to invite you.";
  return <Link href="/signup" className={AUTH_LINK}>Request access</Link>;
}

/**
 * An install with no account yet has nobody to sign in: it is claimed on the setup page. The login
 * route redirects there itself when the server could read the edition; this is for when it could not.
 */
export function LoginSetupRedirect() {
  const { edition } = useEdition();
  const router = useRouter();
  useEffect(() => {
    if (edition?.setupRequired) router.replace("/setup");
  }, [edition?.setupRequired, router]);
  return null;
}
