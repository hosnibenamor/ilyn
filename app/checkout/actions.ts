"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { confirmOtp, PaymentError, startPayment } from "@/lib/payments";
import type { ProviderId } from "@/lib/payments/providers";

export type CheckoutState =
  | { step: "choose"; error?: string }
  | { step: "otp"; paymentId: string; phone: string; error?: string }
  | { step: "redirect"; url: string };

export async function checkoutAction(prev: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const u = await getUser();
  if (!u) redirect("/login?next=/plans");
  const intent = String(fd.get("intent"));
  try {
    if (intent === "start") {
      const plan = String(fd.get("plan")), provider = String(fd.get("provider")) as ProviderId, phone = String(fd.get("phone") ?? "");
      const r = await startPayment(u.id, plan, provider, phone);
      if (r.next === "redirect") return { step: "redirect", url: r.url };
      return { step: "otp", paymentId: r.paymentId, phone };
    }
    if (intent === "otp" && prev.step === "otp") {
      await confirmOtp(u.id, prev.paymentId, String(fd.get("otp") ?? ""));
    } else return { step: "choose" };
  } catch (e) {
    if (e instanceof PaymentError) {
      const msg = e.message;
      if (prev.step === "otp" && intent === "otp" && !/ابدأ من جديد/.test(msg)) return { ...prev, error: msg };
      return { step: "choose", error: msg };
    }
    throw e;
  }
  redirect("/account?paid=1");
}
