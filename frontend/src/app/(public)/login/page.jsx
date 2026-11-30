import { redirect } from "next/navigation";

import { AuthFooter } from "@/components/auth/AuthFooter";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { LoginForm } from "@/components/auth/LoginForm";
import { EditionProvider } from "@/lib/api/EditionProvider";
import { readEdition } from "@/lib/api/editionServer";
import { GuestOnlyRoute } from "@/lib/auth/GuestOnlyRoute";

export const metadata = { title: "Sign in" };

/** Public sign-in route for pre-provisioned users; someone already signed in is sent on. */
export default async function LoginPage() {
  const edition = await readEdition();
  if (edition?.setupRequired) redirect("/setup");
  return (
    <EditionProvider edition={edition}>
      <AuthFrame pageFooter={<AuthFooter />}><GuestOnlyRoute><LoginForm /></GuestOnlyRoute></AuthFrame>
    </EditionProvider>
  );
}
