import Link from "next/link";
import { logout } from "@/app/auth-actions";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { listPayments, PROVIDERS } from "@/lib/payments";
import { lyd } from "@/lib/plans";
import { getSubscription } from "@/lib/subscriptions";

export const metadata = { title: "حسابي" };

const date = (d: Date) => new Date(d).toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
const STATUS: Record<string, string> = { paid: "مدفوع", failed: "فشل", expired: "منتهٍ", pending: "قيد الانتظار", awaiting_otp: "بانتظار الرمز" };

export default async function Account({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const u = await requireUser("/account");
  const [sub, pays, counts] = await Promise.all([
    getSubscription(u.id),
    listPayments(u.id),
    q<{ list: number; watching: number }>(
      `SELECT (SELECT count(*)::int FROM my_list WHERE user_id=$1) AS list,
              (SELECT count(DISTINCT se.series_id)::int FROM watch_progress w JOIN episodes e ON e.id=w.episode_id JOIN seasons se ON se.id=e.season_id WHERE w.user_id=$1) AS watching`, [u.id]),
  ]);
  const justPaid = (await searchParams).paid === "1";
  const daysLeft = sub?.active ? Math.ceil((+new Date(sub.current_period_end) - Date.now()) / 864e5) : 0;
  return (
    <>
      <div className="vh"><h1>أهلاً {u.name}</h1><p dir="ltr" style={{ textAlign: "right" }}>{u.email}</p></div>
      <div className="band" style={{ paddingTop: 0 }}><div className="stack2">
        {justPaid && <div className="panel ok okmark" role="status"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M14 25l7 7 13-14" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>تم الدفع وتفعيل اشتراكك. مشاهدة ممتعة!</div>}
        <div className="panel">
          <h2 style={{ fontSize: 30, marginBottom: 12 }}>الاشتراك{" "}
            <span className={`st ${sub?.active ? (daysLeft <= 5 ? "warn" : "on") : "off"}`}>{sub?.active ? (daysLeft <= 5 ? `ينتهي خلال ${daysLeft} أيام` : "فعّال") : sub ? "منتهٍ" : "غير مشترك"}</span></h2>
          {sub ? (
            <dl className="kv">
              <dt>الباقة</dt><dd>{sub.plan_name}</dd>
              <dt>الشاشات</dt><dd>{sub.max_streams} في نفس الوقت</dd>
              <dt>{sub.active ? "صالح حتى" : "انتهى في"}</dt><dd>{date(sub.current_period_end)}</dd>
            </dl>
          ) : <p className="mute">لم تشترك بعد. اختر باقة لتبدأ المشاهدة.</p>}
          <div className="acts">
            {sub?.active ? <>
              <Link className="btn pri" href={`/checkout?plan=${sub.plan_code}`}>مدّد اشتراكك</Link>
              {sub.plan_code === "monthly" && <Link className="btn sec" href="/checkout?plan=yearly">انتقل للسنوي ووفّر</Link>}
            </> : <Link className="btn pri" href="/plans">اختر باقة</Link>}
          </div>
          {sub?.active && <p className="mute small" style={{ marginBottom: 0 }}>لا يوجد تجديد تلقائي. التمديد يُضاف إلى نهاية مدتك الحالية فلا تخسر أي يوم.</p>}
        </div>
        <div className="panel">
          <h2 style={{ fontSize: 30, marginBottom: 12 }}>المدفوعات</h2>
          {pays.length ? (
            <div className="scroll"><table className="tbl"><thead><tr><th>التاريخ</th><th>الباقة</th><th>الطريقة</th><th>المبلغ</th><th>الحالة</th></tr></thead>
              <tbody>{pays.map((p) => (
                <tr key={p.id}><td>{date(p.created_at)}</td><td>{p.plan_name}</td><td>{PROVIDERS.find((x) => x.id === p.provider)?.label}</td>
                  <td>{lyd(p.amount_dirham)}</td><td>{STATUS[p.status]}</td></tr>))}</tbody></table></div>
          ) : <p className="mute" style={{ margin: 0 }}>لا توجد مدفوعات بعد.</p>}
        </div>
        <div className="panel">
          <h2 style={{ fontSize: 30, marginBottom: 12 }}>نشاطي</h2>
          <dl className="kv"><dt>في قائمتي</dt><dd>{counts[0].list} مسلسل</dd><dt>شاهدت من</dt><dd>{counts[0].watching} مسلسل</dd></dl>
          <form action={logout}><button className="btn sec">تسجيل الخروج</button></form>
        </div>
      </div></div>
    </>
  );
}
