import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getUser, googleConfigured, safeNext } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Sign in", description: "Sign in to FramesFlow with Google or an email code.", path: "/login", noindex: true });

const ERRORS: Record<string, string> = {
  google_off: "Google sign-in is not set up on this site yet. Use an email code instead.",
  google_cancel: "Google sign-in was cancelled. You can try again or use an email code.",
  google_state: "The Google sign-in session expired. Start again.",
  google_failed: "Google did not confirm your email address. Try again or use an email code.",
  blocked: "This account cannot sign in. Contact support for help.",
  not_admin: "That account does not have admin access.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getUser();
  if (user) redirect(next);
  const devHint = process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST;
  return (
    <section className="login-shell sec-tight">
      <div className="wrap">
        <div className="login-card">
          <div>
            <h1 style={{ fontSize: "1.9rem" }}>Sign in to FramesFlow</h1>
            <p className="lede" style={{ marginTop: 8, fontSize: "1rem" }}>
              New here? The same steps create your account.
            </p>
          </div>
          {sp.error && ERRORS[sp.error] ? <p className="form-error" role="alert">{ERRORS[sp.error]}</p> : null}
          <LoginForm next={next} googleOn={googleConfigured()} devHint={devHint} />
          <p className="hint">
            By continuing you agree to the <a href="/legal/terms" className="link">terms</a> and the <a href="/legal/privacy" className="link">privacy policy</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
