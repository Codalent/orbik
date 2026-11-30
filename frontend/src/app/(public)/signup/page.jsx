import { AuthFooter } from "@/components/auth/AuthFooter";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { SignupPage } from "@/components/auth/SignupPage";
import { EditionProvider } from "@/lib/api/EditionProvider";
import { readEdition } from "@/lib/api/editionServer";
import { GuestOnlyRoute } from "@/lib/auth/GuestOnlyRoute";

export const metadata = { title: "Join" };

/**
 * Asking the install's admins for access, or, where a deployment's extension adds one, its own way
 * to make an account. Someone already signed in is sent on.
 */
export default async function SignupRoute({ searchParams }) {
  const [edition, query] = await Promise.all([readEdition(), searchParams]);
  return (
    <EditionProvider edition={edition}>
      <AuthFrame pageFooter={<AuthFooter />}><GuestOnlyRoute><SignupPage query={query} /></GuestOnlyRoute></AuthFrame>
    </EditionProvider>
  );
}
