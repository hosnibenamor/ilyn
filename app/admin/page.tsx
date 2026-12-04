import { one, q } from "@/lib/db";
import { lyd } from "@/lib/plans";
import { Eq } from "@/components/icons";

export default async function AdminHome() {
  const s = (await one<{ users: number; active: number; monthly: number; yearly: number; rev30: number; series: number; episodes: number; watching: number }>(`
    SELECT (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM subscriptions WHERE current_period_end > now()) AS active,
      (SELECT count(*)::int FROM subscriptions WHERE current_period_end > now() AND plan_code='monthly') AS monthly,
      (SELECT count(*)::int FROM subscriptions WHERE current_period_end > now() AND plan_code='yearly') AS yearly,
      (SELECT COALESCE(sum(amount_dirham),0)::int FROM payments WHERE status='paid' AND paid_at > now() - interval '30 days') AS rev30,
      (SELECT count(*)::int FROM series) AS series, (SELECT count(*)::int FROM episodes) AS episodes,
      (SELECT count(*)::int FROM stream_sessions WHERE last_seen > now() - interval '90 seconds') AS watching`))!;
  const byProvider = await q<{ provider: string; n: number; total: number }>(
    `SELECT provider, count(*)::int AS n, sum(amount_dirham)::int AS total FROM payments WHERE status='paid' AND paid_at > now() - interval '30 days' GROUP BY provider ORDER BY total DESC`);
  const expiring = await one<{ n: number }>(`SELECT count(*)::int AS n FROM subscriptions WHERE current_period_end BETWEEN now() AND now() + interval '7 days'`);
  const L: Record<string, string> = { libyana: "ليبيانا", almadar: "المدار", card: "بطاقة مصرفية" };
  return (
    <>
      <h1>نظرة عامة</h1>
      <div className="stats">
        <div className="stat"><span className="mute">مشتركون فعّالون</span><b>{s.active}</b><span className="small mute">{s.monthly} شهري · {s.yearly} سنوي</span></div>
        <div className="stat"><span className="mute">إيراد آخر 30 يوماً</span><b>{lyd(s.rev30)}</b></div>
        <div className="stat"><span className="mute">يشاهدون الآن{s.watching > 0 && <Eq />}</span><b>{s.watching}</b></div>
        <div className="stat"><span className="mute">ينتهي اشتراكهم خلال 7 أيام</span><b>{expiring?.n ?? 0}</b></div>
        <div className="stat"><span className="mute">الحسابات المسجلة</span><b>{s.users}</b></div>
        <div className="stat"><span className="mute">المكتبة</span><b>{s.series}</b><span className="small mute">مسلسل · {s.episodes} حلقة</span></div>
      </div>
      <div className="panel">
        <h2 style={{ fontSize: 26, marginBottom: 10 }}>الإيراد حسب طريقة الدفع (30 يوماً)</h2>
        {byProvider.length ? byProvider.map((p) => (
          <div key={p.provider} style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) auto", gap: 12, alignItems: "center", margin: "8px 0" }}>
            <span>{L[p.provider]}</span>
            <div className="bar" style={{ height: 10, margin: 0 }}><span style={{ width: `${(p.total / byProvider[0].total) * 100}%` }} /></div>
            <b style={{ whiteSpace: "nowrap" }}>{lyd(p.total)} · {p.n}</b>
          </div>)) : <p className="mute">لا مدفوعات بعد.</p>}
      </div>
    </>
  );
}
