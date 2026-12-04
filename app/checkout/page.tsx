import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PROVIDERS } from "@/lib/payments";
import { MOCK_OTP } from "@/lib/payments/providers";
import { getPlan, listPlans, lyd } from "@/lib/plans";
import { getSubscription } from "@/lib/subscriptions";
import CheckoutForm from "./CheckoutForm";

export const metadata = { title: "الدفع" };

export default async function Checkout({ searchParams }: { searchParams: Promise<{ plan?: string; failed?: string }> }) {
  const sp = await searchParams;
  const code = sp.plan ?? "yearly";
  const u = await requireUser(`/checkout?plan=${code}`);
  const [plan, plans, sub] = await Promise.all([getPlan(code), listPlans(), getSubscription(u.id)]);
  if (!plan) notFound();
  const monthly = plans.find((p) => p.code === "monthly");
  const base = sub?.active ? new Date(sub.current_period_end) : new Date();
  const until = new Date(+base + plan.interval_days * 864e5).toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
  const mock = (process.env.PAYMENTS_MODE ?? "mock") === "mock";
  return (
    <div className="panel narrow" style={{ maxWidth: 540 }}>
      <h1>{plan.name}</h1>
      <div className="sum">
        <div><span>المبلغ</span><b>{lyd(plan.price_dirham)}</b></div>
        {plan.code === "yearly" && monthly && <div className="ok"><span>توفير مقارنة بالشهري</span><b>{lyd(monthly.price_dirham * 12 - plan.price_dirham)}</b></div>}
        <div><span>{sub?.active ? "يمتد اشتراكك حتى" : "صالح حتى"}</span><b>{until}</b></div>
      </div>
      <CheckoutForm plan={plan.code} amount={lyd(plan.price_dirham)} providers={PROVIDERS} failed={sp.failed === "1"} />
      {mock && <p className="small mute" style={{ marginBottom: 0 }}>وضع التطوير: لا يُدفع أي مبلغ حقيقي. رمز التأكيد في الوضع التجريبي هو {MOCK_OTP}.</p>}
    </div>
  );
}
