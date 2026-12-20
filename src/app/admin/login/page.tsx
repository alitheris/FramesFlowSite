import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { LogoMark } from "@/components/site/Logo";
import { getUser, googleConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_off: "Google sign-in is not set up yet. Use an email code instead.",
  google_cancel: "Google sign-in was cancelled. You can try again or use an email code.",
  google_state: "The Google sign-in session expired. Start again.",
  google_failed: "Google did not confirm your email address. Try again or use an email code.",
  blocked: "This account cannot sign in.",
  not_admin: "That account does not have admin access.",
};

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const user = await getUser();
  if (user) redirect(user.role === "admin" ? "/" : "/denied");
  const devHint = process.env.NODE_ENV !== "production" && !process.env.SMTP_HOST;
  return (
    <main className="adm-login">
      <div className="login-card">
        <div>
          <LogoMark size={44} />
          <h1 style={{ fontSize: "1.8rem", marginTop: 14 }}>FramesFlow admin</h1>
          <p className="lede" style={{ marginTop: 8, fontSize: "1rem" }}>
            Sign in with an admin email address.
          </p>
        </div>
        {sp.error && ERRORS[sp.error] ? (
          <p className="form-error" role="alert">
            {ERRORS[sp.error]}
          </p>
        ) : null}
        <LoginForm next="/" googleOn={googleConfigured()} devHint={devHint} />
      </div>
    </main>
  );
}
