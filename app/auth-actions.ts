"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkPassword, createSession, destroySession, hashPassword } from "@/lib/auth";
import { one } from "@/lib/db";

export type FormState = { error?: string } | undefined;

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

const SignUp = z.object({
  name: z.string().trim().min(2, "اكتب اسمك.").max(60),
  email: z.string().trim().toLowerCase().email("اكتب بريداً إلكترونياً صحيحاً.").max(120),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل.").max(200),
});

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const r = SignUp.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!r.success) return { error: r.error.issues[0].message };
  const exists = await one("SELECT 1 FROM users WHERE lower(email)=$1", [r.data.email]);
  if (exists) return { error: "هذا البريد مسجّل. سجّل الدخول بدلاً من ذلك." };
  const admins = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  const u = await one<{ id: string }>(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id",
    [r.data.name, r.data.email, await hashPassword(r.data.password), admins.includes(r.data.email) ? "admin" : "viewer"],
  );
  await createSession(u!.id);
  const next = safeNext(fd.get("next"));
  redirect(next === "/" ? "/plans" : next);
}

// Compared against when the account doesn't exist, so both cases take as long.
let dummy: Promise<string> | null = null;
const DUMMY = () => (dummy ??= hashPassword("not-a-real-password"));

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase(), pw = String(fd.get("password") ?? "");
  const u = await one<{ id: string; password_hash: string }>("SELECT id, password_hash FROM users WHERE lower(email)=$1", [email]);
  const ok = await checkPassword(pw, u?.password_hash ?? (await DUMMY()));
  if (!u || !ok) return { error: "البريد أو كلمة المرور غير صحيحة." };
  await createSession(u.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
