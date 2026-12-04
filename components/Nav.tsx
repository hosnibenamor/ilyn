import Link from "next/link";
import { getUser } from "@/lib/auth";
import { Logo } from "./icons";

export default async function Nav() {
  const u = await getUser();
  return (
    <header className="nav">
      <Link className="logo" href="/"><Logo />إيلين</Link>
      <nav className="links" aria-label="الأقسام">
        <Link href="/">الرئيسية</Link>
        <Link href="/browse/ly">دراما ليبية</Link>
        <Link href="/browse/ar">دراما عربية</Link>
        <Link href="/my-list">قائمتي</Link>
        <Link href="/plans">الباقات</Link>
        {u?.role === "admin" && <Link href="/admin">الإدارة</Link>}
      </nav>
      <div className="navend">
        <form action="/search" role="search">
          <input className="search" type="search" name="q" placeholder="ابحث عن مسلسل" aria-label="بحث" />
        </form>
        {u ? (
          <Link className="av" href="/account" aria-label="حسابي">{u.name.trim()[0] ?? "؟"}</Link>
        ) : (
          <Link className="btn pri" href="/signup">اشترك</Link>
        )}
      </div>
    </header>
  );
}
