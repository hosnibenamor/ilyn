import Link from "next/link";
import { notFound } from "next/navigation";
import { getEpisodes, type Series } from "@/lib/catalog";
import { one } from "@/lib/db";
import { deleteEpisode, deleteSeries } from "../../actions";
import { EpisodeForm, SeriesForm } from "../../forms";

export default async function EditSeries({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await one<Series>("SELECT * FROM series WHERE id=$1", [id]);
  if (!s) notFound();
  const eps = await getEpisodes(id, true);
  const last = eps[eps.length - 1];
  return (
    <div style={{ maxWidth: 900, display: "grid", gap: 20 }}>
      <div className="acts" style={{ justifyContent: "space-between" }}><h1 style={{ margin: 0 }}>{s.title}</h1>
        {s.published && <Link className="btn sec" href={`/series/${s.slug}`}>عرض في الموقع</Link>}</div>
      <SeriesForm s={s} />
      <div className="panel">
        <h2 style={{ fontSize: 26, marginBottom: 8 }}>الحلقات ({eps.length})</h2>
        {eps.length ? <div className="scroll"><table className="tbl"><thead><tr><th>م</th><th>ح</th><th>العنوان</th><th>فيديو</th><th>الحالة</th><th></th></tr></thead>
          <tbody>{eps.map((e) => (
            <tr key={e.id}><td>{e.season_number}</td><td>{e.number}</td><td>{e.title}</td><td>{e.video_url ? "✓" : <span className="lock">ناقص</span>}</td>
              <td>{e.published ? "منشورة" : "مسودة"}</td>
              <td><form action={deleteEpisode}><input type="hidden" name="id" value={e.id} /><button className="btn sec" style={{ minHeight: 36, padding: "0 12px" }}>حذف</button></form></td></tr>))}</tbody>
        </table></div> : <p className="mute">لا حلقات بعد.</p>}
      </div>
      <EpisodeForm seriesId={s.id} nextSeason={last?.season_number ?? 1} nextNumber={(last?.number ?? 0) + 1} />
      <form action={deleteSeries}><input type="hidden" name="id" value={s.id} />
        <button className="btn sec" style={{ color: "#ff8f7a" }}>حذف المسلسل نهائياً</button></form>
    </div>
  );
}
