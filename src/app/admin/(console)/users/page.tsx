import Link from "next/link";
import { Empty, Head } from "@/components/admin/Bits";
import { listUsers } from "@/lib/admin";
import { isAdminEmail } from "@/lib/config";
import { PLAN_BY_ID, fmtNum, type PlanId } from "@/lib/plans";
import { fmtDate, now } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const rows = await listUsers(q);
  return (
    <>
      <Head title="Users" sub={`${rows.length} shown. Newest first.`}>
        <form className="adm-search" action="/users" method="get" role="search">
          <label className="sr-only" htmlFor="u-q">
            Search users
          </label>
          <input id="u-q" className="input" name="q" defaultValue={q} placeholder="Email or name" />
          <button className="btn btn-ink btn-sm" type="submit">
            <span className="btn-label">Search</span>
          </button>
        </form>
      </Head>
      {rows.length === 0 ? (
        <Empty>{q ? "No users match that search." : "No users yet."}</Empty>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>User</th>
                <th>Plan</th>
                <th>Credits</th>
                <th>Orders</th>
                <th>Joined</th>
                <th>Last sign-in</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => {
                const live = u.plan_id && u.plan_until && u.plan_until > now();
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="adm-title-cell">
                        <Link href={`/users/${u.id}`}>{u.email}</Link>
                        <small>
                          {u.name ?? "No name"}
                          {isAdminEmail(u.email) ? " · admin" : ""}
                          {u.blocked ? " · blocked" : ""}
                        </small>
                      </div>
                    </td>
                    <td>{live ? PLAN_BY_ID[u.plan_id as PlanId]?.name ?? u.plan_id : "None"}</td>
                    <td className="num">{fmtNum(u.credits, 0)}</td>
                    <td className="num">{u.orders}</td>
                    <td className="num">{fmtDate(u.created_at)}</td>
                    <td className="num">{u.last_login_at ? fmtDate(u.last_login_at) : "Never"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
