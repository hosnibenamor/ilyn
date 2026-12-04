import Link from "next/link";
import { q } from "@/lib/db";

export default async function AdminSeries() {
  const rows = await q<{ id: string; title: string; origin: string; published: boolean; is_featured: boolean; eps: number; views: number }>(`
    SELECT s.id, s.title, s.origin, s.published, s.is_featured,
      (SELECT count(*)::int FROM episodes e JOIN seasons se ON se.id=e.season_id WHERE se.series_id=s.id) AS eps,
      (SELECT count(DISTINCT w.user_id)::int FROM watch_progress w JOIN episodes e ON e.id=w.episode_id JOIN seasons se ON se.id=e.season_id WHERE se.series_id=s.id) AS views
    FROM series s ORDER BY s.created_at DESC`);
  return (
    <>
      <div className="acts" style={{ justifyContent: "space-between", marginBottom: 16 }}><h1 style={{ margin: 0 }}>المسلسلات</h1><Link className="btn pri" href="/admin/series/new">مسلسل جديد</Link></div>
      <div className="scroll"><table className="tbl">
        <thead><tr><th>العنوان</th><th>القسم</th><th>الحلقات</th><th>مشاهدون</th><th>الحالة</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td><Link href={`/admin/series/${r.id}`} style={{ color: "var(--acc2)" }}>{r.title}</Link>{r.is_featured && " ★"}</td>
            <td>{r.origin === "ly" ? "ليبية" : "عربية"}</td><td>{r.eps}</td><td>{r.views}</td>
            <td><span className={`st ${r.published ? "on" : "off"}`}>{r.published ? "منشور" : "مسودة"}</span></td></tr>))}</tbody>
      </table></div>
      {!rows.length && <p className="mute">لا مسلسلات بعد.</p>}
    </>
  );
}
