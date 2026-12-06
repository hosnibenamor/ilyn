import Link from "next/link";
import { getUser } from "@/lib/auth";
import { listPlans, lyd } from "@/lib/plans";
import { getSubscription } from "@/lib/subscriptions";

export default async function PlansGrid() {
  const [plans, u] = await Promise.all([listPlans(), getUser()]);
  const sub = u ? await getSubscription(u.id) : null;
  const monthly = plans.find((p) => p.code === "monthly");
  return (
    <div className="plans">
      {plans.map((p) => {
        const yearly = p.code === "yearly";
        const saving = yearly && monthly ? monthly.price_dirham * 12 - p.price_dirham : 0;
        const current = sub?.active && sub.plan_code === p.code;
        return (
          <div key={p.code} className={`plan ${yearly ? "best" : ""}`}>
            {saving > 0 && <span className="save">وفّر {lyd(saving)}</span>}
            <h3>{p.name}</h3>
            <div className="price">{p.price_dirham / 1000} <small>د.ل / {yearly ? "سنوياً" : "شهرياً"}</small></div>
            <div className="mute">{yearly ? `حوالي ${(p.price_dirham / 12000).toFixed(1)} د.ل شهرياً` : "ادفع شهراً بشهر، بلا التزام"}</div>
            <ul>
              <li>كل المسلسلات الليبية والعربية</li>
              <li>بلا إعلانات</li>
              <li>{p.max_streams === 4 ? "أربع شاشات" : "شاشتان"} في نفس الوقت</li>
              <li>جودة {p.max_quality === "2160p" ? "4K حيث تتوفر" : "Full HD"}</li>
              {yearly && <li>عرض مبكر للحلقات الجديدة</li>}
            </ul>
            {current ? (
              <Link className="btn sec" href="/account">باقتك الحالية</Link>
            ) : (
              <Link className={`btn ${yearly ? "pri" : "sec"}`} href={`/checkout?plan=${p.code}`}>
                {sub?.active ? "انتقل لهذه الباقة" : `اشترك ${yearly ? "سنوياً" : "شهرياً"}`}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
