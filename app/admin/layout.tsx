import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin">
      <nav aria-label="الإدارة">
        <Link href="/admin">نظرة عامة</Link>
        <Link href="/admin/series">المسلسلات</Link>
        <Link href="/admin/users">المشتركون</Link>
        <Link href="/admin/payments">المدفوعات</Link>
      </nav>
      <section>{children}</section>
    </div>
  );
}
