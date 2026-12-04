import { q } from "@/lib/db";
import { lyd } from "@/lib/plans";

const L: Record<string, string> = { libyana: "ليبيانا", almadar: "المدار", card: "بطاقة" };
const S: Record<string, string> = { paid: "مدفوع", failed: "فشل", expired: "منتهٍ", pending: "قيد الانتظار", awaiting_otp: "بانتظار الرمز" };

export default async function AdminPayments() {
  const rows = await q<{ id: string; created_at: Date; email: string; plan_code: string; provider: string; amount_dirham: number; status: string; phone: string | null; provider_ref: string | null }>(`
    SELECT p.id, p.created_at, u.email, p.plan_code, p.provider, p.amount_dirham, p.status, p.phone, p.provider_ref
    FROM payments p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 300`);
  return (
    <>
      <h1>المدفوعات</h1>
      <div className="scroll"><table className="tbl">
        <thead><tr><th>الوقت</th><th>المشترك</th><th>الباقة</th><th>الطريقة</th><th>الهاتف</th><th>المبلغ</th><th>الحالة</th><th>مرجع المزود</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{new Date(r.created_at).toLocaleString("ar-LY")}</td><td dir="ltr" style={{ textAlign: "right" }}>{r.email}</td>
            <td>{r.plan_code === "yearly" ? "سنوي" : "شهري"}</td><td>{L[r.provider]}</td><td dir="ltr">{r.phone ?? "—"}</td>
            <td>{lyd(r.amount_dirham)}</td><td><span className={`st ${r.status === "paid" ? "on" : "off"}`}>{S[r.status]}</span></td>
            <td dir="ltr" className="small">{r.provider_ref ?? "—"}</td></tr>))}</tbody>
      </table></div>
      {!rows.length && <p className="mute">لا مدفوعات بعد.</p>}
    </>
  );
}
