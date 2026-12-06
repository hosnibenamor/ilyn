import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { lyd } from "@/lib/plans";
import { sign, verifySig } from "@/lib/payments/providers";

/** Stand-in for the bank's card page. Exists only in mock mode. */
export default async function MockGateway({ searchParams }: { searchParams: Promise<{ payment?: string; sig?: string }> }) {
  if ((process.env.PAYMENTS_MODE ?? "mock") !== "mock") notFound();
  const { payment, sig } = await searchParams;
  if (!payment || !verifySig(payment, sig ?? null)) notFound();
  const p = await one<{ amount_dirham: number; status: string }>("SELECT amount_dirham, status FROM payments WHERE id=$1", [payment]);
  if (!p) notFound();
  const link = (r: string) => `/api/payments/callback/card?payment=${payment}&result=${r}&sig=${sign(`${payment}|${r}`)}`;
  return (
    <div className="panel narrow" style={{ borderStyle: "dashed" }}>
      <h1>بوابة دفع تجريبية</h1>
      <p className="mute">في النسخة الحقيقية تظهر هنا صفحة المصرف لإدخال بيانات البطاقة. لا تُطلب هنا أي بيانات.</p>
      <div className="sum"><div><span>المبلغ</span><b>{lyd(p.amount_dirham)}</b></div></div>
      <div className="acts">
        <a className="btn pri" href={link("approved")}>محاكاة دفع ناجح</a>
        <a className="btn sec" href={link("declined")}>محاكاة رفض البطاقة</a>
      </div>
    </div>
  );
}
