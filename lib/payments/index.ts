import { one, q, tx } from "../db";
import { getPlan } from "../plans";
import { grantPeriod } from "../subscriptions";
import { normalizeLyPhone, operatorOf } from "./phone";
import { getProvider, ProviderNotConfigured, type PaymentRow, type ProviderId } from "./providers";

export const PROVIDERS: { id: ProviderId; label: string; hint: string }[] = [
  { id: "libyana", label: "ليبيانا", hint: "يُخصم من رصيد خطك أو فاتورتك" },
  { id: "almadar", label: "المدار", hint: "يُخصم من رصيد خطك أو فاتورتك" },
  { id: "card", label: "بطاقة مصرفية", hint: "بطاقات المصارف الليبية" },
];

const OTP_TTL_MIN = 10;
const MAX_OTP_ATTEMPTS = 5;

export class PaymentError extends Error {}

export async function startPayment(userId: string, planCode: string, provider: ProviderId, rawPhone?: string) {
  const plan = await getPlan(planCode);
  if (!plan) throw new PaymentError("الباقة غير موجودة.");
  if (!PROVIDERS.some((p) => p.id === provider)) throw new PaymentError("طريقة الدفع غير معروفة.");

  let phone: string | null = null;
  if (provider !== "card") {
    phone = normalizeLyPhone(rawPhone ?? "");
    if (!phone) throw new PaymentError("اكتب رقم هاتف ليبي صحيحاً، مثل 0912345678.");
    if (operatorOf(phone) !== provider)
      throw new PaymentError(provider === "libyana" ? "رقم ليبيانا يبدأ بـ 091 أو 094." : "رقم المدار يبدأ بـ 092 أو 095.");
  }

  const p = (await one<PaymentRow>(
    `INSERT INTO payments (user_id, plan_code, amount_dirham, provider, phone) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [userId, plan.code, plan.price_dirham, provider, phone],
  ))!;

  try {
    const r = await getProvider(provider).start(p);
    await q("UPDATE payments SET provider_ref=$2, status=$3 WHERE id=$1", [p.id, r.providerRef, r.kind === "otp" ? "awaiting_otp" : "pending"]);
    return r.kind === "otp" ? { paymentId: p.id, next: "otp" as const } : { paymentId: p.id, next: "redirect" as const, url: r.url };
  } catch (e) {
    await q("UPDATE payments SET status='failed', meta=meta||$2 WHERE id=$1", [p.id, JSON.stringify({ error: String(e) })]);
    if (e instanceof ProviderNotConfigured) throw new PaymentError("طريقة الدفع هذه غير متاحة حالياً. جرّب طريقة أخرى.");
    throw new PaymentError("تعذّر بدء عملية الدفع. حاول مرة أخرى.");
  }
}

export async function confirmOtp(userId: string, paymentId: string, otp: string) {
  const p = await one<PaymentRow>("SELECT * FROM payments WHERE id=$1 AND user_id=$2", [paymentId, userId]);
  if (!p || p.status !== "awaiting_otp") throw new PaymentError("هذه العملية لم تعد صالحة. ابدأ من جديد.");
  if (Date.now() - new Date(p.created_at).getTime() > OTP_TTL_MIN * 60e3) {
    await q("UPDATE payments SET status='expired' WHERE id=$1", [p.id]);
    throw new PaymentError("انتهت صلاحية الرمز. ابدأ من جديد.");
  }
  const provider = getProvider(p.provider);
  const r = await provider.confirmOtp!(p, otp.trim());
  if (r === "paid") return markPaid(p.id);
  const attempts = p.attempts + 1;
  await q("UPDATE payments SET attempts=$2, status=$3 WHERE id=$1", [p.id, attempts, r === "failed" || attempts >= MAX_OTP_ATTEMPTS ? "failed" : "awaiting_otp"]);
  if (r === "failed") throw new PaymentError("رفض المشغّل العملية. تأكد من رصيدك وحاول مجدداً.");
  if (attempts >= MAX_OTP_ATTEMPTS) throw new PaymentError("تجاوزت عدد المحاولات. ابدأ من جديد.");
  throw new PaymentError(`الرمز غير صحيح. تبقّى ${MAX_OTP_ATTEMPTS - attempts} محاولات.`);
}

/** Idempotent: a payment is credited once even if the gateway calls back twice. */
export async function markPaid(paymentId: string, providerRef?: string) {
  return tx(async (c) => {
    const p = (await c.query<PaymentRow>("SELECT * FROM payments WHERE id=$1 FOR UPDATE", [paymentId])).rows[0];
    if (!p) throw new PaymentError("العملية غير موجودة.");
    if (p.status === "paid") return p;
    if (p.status === "failed" || p.status === "expired") throw new PaymentError("العملية منتهية.");
    const plan = (await c.query<{ interval_days: number }>("SELECT interval_days FROM plans WHERE code=$1", [p.plan_code])).rows[0];
    await c.query("UPDATE payments SET status='paid', paid_at=now(), provider_ref=COALESCE($2, provider_ref) WHERE id=$1", [p.id, providerRef ?? null]);
    await grantPeriod(c, p.user_id, p.plan_code, plan.interval_days);
    return { ...p, status: "paid" };
  });
}

export async function handleCallback(provider: ProviderId, params: URLSearchParams) {
  const r = await getProvider(provider).verifyCallback?.(params);
  if (!r) return null;
  if (r.status === "paid") await markPaid(r.paymentId, r.providerRef);
  else await q("UPDATE payments SET status='failed' WHERE id=$1 AND status IN ('pending','awaiting_otp')", [r.paymentId]);
  return r;
}

export const listPayments = (userId: string) =>
  q<PaymentRow & { plan_name: string }>(
    "SELECT p.*, pl.name AS plan_name FROM payments p JOIN plans pl ON pl.code=p.plan_code WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20",
    [userId],
  );
