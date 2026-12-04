"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type FormState } from "@/app/auth-actions";

export default function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : signup, undefined);
  const q = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="panel narrow">
      <h1>{mode === "login" ? "تسجيل الدخول" : "أنشئ حسابك"}</h1>
      <p className="mute" style={{ margin: 0 }}>{mode === "login" ? "أهلاً بعودتك إلى إيلين." : "خطوة واحدة، ثم تختار باقتك وتبدأ المشاهدة."}</p>
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        {mode === "signup" && <><label htmlFor="name">الاسم</label><input className="in" id="name" name="name" autoComplete="name" required /></>}
        <label htmlFor="email">البريد الإلكتروني</label>
        <input className="in" id="email" name="email" type="email" dir="ltr" autoComplete="email" required />
        <label htmlFor="password">كلمة المرور</label>
        <input className="in" id="password" name="password" type="password" dir="ltr" minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "login" ? "current-password" : "new-password"} required />
        <div className="err" role="alert">{state?.error}</div>
        <button className="btn pri full" disabled={pending}>{pending ? "لحظة…" : mode === "login" ? "دخول" : "إنشاء الحساب"}</button>
      </form>
      <p style={{ marginBottom: 0 }}>
        {mode === "login" ? <>ليس لديك حساب؟ <Link href={`/signup${q}`} style={{ color: "var(--acc2)" }}>أنشئ حساباً</Link></>
          : <>لديك حساب؟ <Link href={`/login${q}`} style={{ color: "var(--acc2)" }}>سجّل الدخول</Link></>}
      </p>
    </div>
  );
}
