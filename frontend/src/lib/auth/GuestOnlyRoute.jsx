"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { NeutralLoading } from "@/components/NeutralLoading";
import { workspaceHomePath } from "@/lib/workspaces/home";
import { returnPathFromCurrentUrl } from "./returnPath";
import { useAuth } from "./AuthProvider";

/**
 * The other side of `ProtectedRoute`, for the sign-in and signup pages: somebody already signed in
 * has no use for either form and is sent on, where signing in would have sent them — the page in
 * `next` if there is one (the OAuth consent screen, say), else their workspace, else the form that
 * makes one.
 *
 * The form does not wait for the session: it is in the server's HTML, so a guest sees it at once.
 * So that a signed-in person never sees it flash first, the page shows the loading state in its
 * place, from the first paint until the session is known, in a browser that was last signed in
 * (`data-signed-in` on <html>, ./signedInHint.js). Both are rendered and CSS picks one, because the
 * server cannot know which; the form stays mounted when the session turns out to be a guest's, so
 * nothing typed meanwhile is lost.
 */
export function GuestOnlyRoute({ children }) {
  const auth = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (auth.status !== "authenticated") return;
    const destination =
      returnPathFromCurrentUrl() ??
      (auth.destination === "workspace-home" ? workspaceHomePath(auth.selectedWorkspaceId) : "/workspaces/new");
    router.replace(destination);
  }, [auth.status, auth.destination, auth.selectedWorkspaceId, router]);
  if (auth.status === "authenticated") return <NeutralLoading inline />;
  return (
    <>
      {auth.status === "loading" && <div className="hidden [[data-signed-in]_&]:contents"><NeutralLoading inline /></div>}
      <div className="contents [[data-signed-in]_&]:hidden">{children}</div>
    </>
  );
}
