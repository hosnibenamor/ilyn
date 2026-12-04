"use client";
import { useActionState, useEffect, useState } from "react";
import { checkoutAction, type CheckoutState } from "./actions";

type P = { id: string; label: string; hint: string };
const COLORS: Record<string, [string, string]> = { libyana: ["#e4007c", "#fff"], almadar: ["#00a3e0", "#fff"], card: ["#ffb35c", "#2a1208"] };

export default function CheckoutForm({ plan, amount, providers, failed }: { plan: string; amount: string; providers: P[]; failed: boolean }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(checkoutAction, { step: "choose", error: failed ? "لم تكتمل عملية الدفع بالبطاقة. حاول مجدداً." : undefined });
  const [prov, setProv] = useState("libyana");
  useEffect(() => { if (state.step === "redirect") location.href = state.url; }, [state]);

  if (state.step === "otp")
    return (
      <form action={action}>
        <input type="hidden" name="intent" value="otp" />
        <p>أرسلنا رسالة برمز التأكيد إلى <b dir="ltr">{state.phone}</b>. اكتب الرمز لتأكيد خصم {amount}.</p>
        <label htmlFor="otp">رمز التأكيد</label>
        <input className="in otp" id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]*" required autoFocus />
        <div className="err" role="alert">{state.error}</div>
        <button className="btn pri full" disabled={pending}>{pending ? "جارٍ التأكيد…" : "تأكيد الدفع"}</button>
      </form>
    );

  return (
    <form action={action}>
      <input type="hidden" name="intent" value="start" />
      <input type="hidden" name="plan" value={plan} />
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 500, marginBottom: 6 }}>طريقة الدفع</legend>
        <div className="choices">
          {providers.map((p) => (
            <label key={p.id} className="choice">
              <input type="radio" name="provider" value={p.id} checked={prov === p.id} onChange={() => setProv(p.id)} />
              <span className="op" style={{ background: COLORS[p.id][0], color: COLORS[p.id][1] }}>{p.label[0]}</span>
              <span><b>{p.label}</b><span className="mute small">{p.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {prov !== "card" && <>
        <label htmlFor="phone">رقم هاتف {prov === "libyana" ? "ليبيانا" : "المدار"}</label>
        <input className="in" id="phone" name="phone" type="tel" dir="ltr" inputMode="tel" autoComplete="tel"
          placeholder={prov === "libyana" ? "091 234 5678" : "092 234 5678"} required />
      </>}
      <div className="err" role="alert">{state.step === "choose" && state.error}</div>
      <button className="btn pri full" disabled={pending || state.step === "redirect"}>
        {pending || state.step === "redirect" ? "لحظة…" : prov === "card" ? `ادفع ${amount} بالبطاقة` : `أرسل رمز التأكيد`}
      </button>
    </form>
  );
}
