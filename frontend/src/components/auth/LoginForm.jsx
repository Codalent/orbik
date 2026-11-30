import { AuthPanel, AuthPanelFoot } from "./AuthFrame";
import { GoogleSignInError } from "./GoogleSignIn";
import { LoginFields } from "./LoginFields";
import { LoginDescription, LoginGoogle, LoginSetupRedirect, LoginSignupPrompt } from "./LoginInstallParts";

/**
 * The sign-in panel. A server component: only the form's fields and the parts that depend on the
 * install are client components, and all of it is in the page's first HTML.
 */
export function LoginForm() {
  return (
    <AuthPanel title="Sign in" description={<LoginDescription />}>
      <LoginSetupRedirect />
      <GoogleSignInError />
      <LoginGoogle />
      <LoginFields />
      <AuthPanelFoot>Need an account? <LoginSignupPrompt /></AuthPanelFoot>
    </AuthPanel>
  );
}
