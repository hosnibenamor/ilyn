import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/auth";

export const metadata = { title: "إنشاء حساب" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next ?? "/";
  if (await getUser()) redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
  return <AuthForm mode="signup" next={next} />;
}
