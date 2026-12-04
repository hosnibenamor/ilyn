import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site band">
      <div><Link className="logo" href="/">إيلين</Link><p>بيت الدراما الليبية والعربية.</p></div>
      <div><h4>تصفّح</h4><Link href="/browse/ly">دراما ليبية</Link><Link href="/browse/ar">دراما عربية</Link><Link href="/my-list">قائمتي</Link></div>
      <div><h4>الحساب</h4><Link href="/account">حسابي</Link><Link href="/plans">الباقات</Link><Link href="/help">المساعدة</Link></div>
      <div><h4>تواصل معنا</h4><p style={{ margin: 0 }}>support@ilyn.ly<br />طرابلس، ليبيا</p></div>
    </footer>
  );
}
