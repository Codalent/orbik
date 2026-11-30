"use client";

import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/utils";

/**
 * The submit button of a form that is in the page's first HTML. Until the page's JavaScript handles
 * the form, the browser would submit it itself, which by default puts what was typed, a password
 * included, in the address. A disabled submit button stops that, the Enter key too. It looks the
 * same meanwhile, so it does not flicker on every load. Such a form also says `method="post"`.
 */
export function AuthSubmit({ pending, children }) {
  const hydrated = useHydrated();
  return (
    <Button className={cn("h-10 w-full", !hydrated && "disabled:opacity-100")} type="submit" disabled={!hydrated || pending}>
      {children}
    </Button>
  );
}
