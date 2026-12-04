import { q } from "@/lib/db";
import { grantDays } from "../actions";

const date = (d: Date | null) => (d ? new Date(d).toLocaleDateString("ar-LY") : "—");

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const term = ((await searchParams).q ?? "").trim();
  const rows = await q<{ id: string; name: string; email: string; created_at: Date; plan_code: string | null; end: Date | null; active: boolean; paid: number }>(`
    SELECT u.id, u.name, u.email, u.created_at, s.plan_code, s.current_period_end AS end, COALESCE(s.current_period_end > now(), false) AS active,
      (SELECT COALESCE(sum(amount_dirham),0)::int FROM payments p WHERE p.user_id=u.id AND p.status='paid') AS paid
    FROM users u LEFT JOIN subscriptions s ON s.user_id=u.id
    WHERE $1='' OR u.email ILIKE '%'||$1||'%' OR u.name ILIKE '%'||$1||'%'
    ORDER BY u.created_at DESC LIMIT 200`, [term]);
  return (
    <>
      <h1>المشتركون</h1>
      <form style={{ marginBottom: 16, maxWidth: 420 }}><input className="in" name="q" defaultValue={term} placeholder="ابحث بالاسم أو البريد" aria-label="بحث" /></form>
      <div className="scroll"><table className="tbl">
        <thead><tr><th>الاسم</th><th>البريد</th><th>الباقة</th><th>صالح حتى</th><th>مجموع المدفوع</th><th>منح أيام</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{r.name}</td><td dir="ltr" style={{ textAlign: "right" }}>{r.email}</td>
            <td>{r.plan_code ? <span className={`st ${r.active ? "on" : "off"}`}>{r.plan_code === "yearly" ? "سنوي" : "شهري"}</span> : "—"}</td>
            <td>{date(r.end)}</td><td>{r.paid / 1000} د.ل</td>
            <td><form action={grantDays} className="acts" style={{ flexWrap: "nowrap" }}>
              <input type="hidden" name="user" value={r.id} /><input type="hidden" name="plan" value={r.plan_code ?? "monthly"} />
              <input className="in" name="days" defaultValue={7} inputMode="numeric" aria-label="عدد الأيام" style={{ width: 70, minHeight: 36 }} />
              <button className="btn sec" style={{ minHeight: 36, padding: "0 12px" }}>منح</button></form></td></tr>))}</tbody>
      </table></div>
      <p className="small mute">«منح أيام» يضيف أياماً مجانية، مثلاً تعويضاً عن عطل.</p>
    </>
  );
}
