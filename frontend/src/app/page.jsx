import { redirect } from "next/navigation";

/**
 * The app's bare address: the sign-in page, sent there by the server. The sign-in page sends
 * someone already signed in on to their workspace, or to the form that makes one (`GuestOnlyRoute`),
 * which is all this address ever did; anyone else gets the form in the first HTML.
 *
 * Deciding here instead, in the browser, left this address an empty page until the session had
 * been read: a person without JavaScript yet, and anything that checks a site without running it
 * (a link preview, a payment provider's review of the domain), saw nothing but a loading state. The
 * web app's server cannot decide either: the session is the API's cookie, and the API may be on
 * another address.
 */
export default function AppEntry() {
  redirect("/login");
}
