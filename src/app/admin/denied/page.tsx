import { redirect } from "next/navigation";
import { LogoMark } from "@/components/site/Logo";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "No access" };

export default async function Denied() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/");
  return (
    <main className="adm-login">
      <div className="login-card">
        <LogoMark size={44} />
        <h1 style={{ fontSize: "1.6rem" }}>This account has no admin access</h1>
        <p className="lede" style={{ fontSize: "1rem" }}>
          You are signed in as {user.email}. Only the addresses listed by the site owner can open the admin console.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="btn btn-ink">
              <span className="btn-label">Sign out</span>
            </button>
          </form>
          <a className="btn btn-line" href={SITE.url}>
            <span className="btn-label">Go to {SITE.name}</span>
          </a>
        </div>
      </div>
    </main>
  );
}
