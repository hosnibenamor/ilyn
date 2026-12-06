import Link from "next/link";
import { notFound } from "next/navigation";
import Art from "@/components/Art";
import { Check, Play, Plus } from "@/components/icons";
import { getUser } from "@/lib/auth";
import { getEpisodes, getSeriesBySlug, inMyList } from "@/lib/catalog";
import { one } from "@/lib/db";
import { hasActiveSubscription } from "@/lib/subscriptions";
import { toggleList } from "./actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getSeriesBySlug((await params).slug);
  return s ? { title: s.title, description: s.description } : {};
}

const mins = (sec: number) => (sec ? `${Math.round(sec / 60)} د` : "");

export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getSeriesBySlug((await params).slug);
  if (!s) notFound();
  const u = await getUser();
  const [eps, saved, subbed, last] = await Promise.all([
    getEpisodes(s.id),
    u ? inMyList(u.id, s.id) : false,
    u ? hasActiveSubscription(u.id) : false,
    u ? one<{ episode_id: string; number: number; season_number: number }>(
      `SELECT w.episode_id, e.number, se.number AS season_number FROM watch_progress w JOIN episodes e ON e.id=w.episode_id
       JOIN seasons se ON se.id=e.season_id WHERE w.user_id=$1 AND se.series_id=$2 ORDER BY w.updated_at DESC LIMIT 1`, [u.id, s.id]) : null,
  ]);
  const seasons = [...new Set(eps.map((e) => e.season_number))];
  const first = eps[0];
  const playId = last?.episode_id ?? first?.id;

  return (
    <>
      <section className="dhero">
        <div className="art live"><Art s={s} kind="backdrop" w={1400} h={600} uid="d" /></div>
        <div className="cap">
          <h1>{s.title}</h1>
          <div className="meta" style={{ marginBottom: 16 }}>{s.year && <span>{s.year}</span>}<span>{s.genre}</span><span>{s.country}</span><span>{eps.length} حلقة</span></div>
          <div className="acts" id="play">
            {playId && <Link className="btn pri pulse" href={`/watch/${playId}`}><Play />{last ? `أكمل الحلقة ${last.number}` : "شاهد الحلقة 1"}</Link>}
            {u ? (
              <form action={toggleList}>
                <input type="hidden" name="series" value={s.id} /><input type="hidden" name="slug" value={s.slug} />
                <button className="btn sec">{saved ? <><Check />في قائمتي</> : <><Plus />أضف لقائمتي</>}</button>
              </form>
            ) : (
              <Link className="btn sec" href={`/login?next=/series/${s.slug}`}><Plus />أضف لقائمتي</Link>
            )}
          </div>
          {u && !subbed && <p className="small" style={{ marginTop: 12 }}>المشاهدة للمشتركين. <Link href="/plans" style={{ color: "var(--acc2)" }}>اختر باقة</Link></p>}
        </div>
      </section>
      <section className="band" style={{ paddingTop: 8 }}>
        <div className="wrap dbody">
          <p style={{ margin: 0, fontSize: 17 }}>{s.description}</p>
          <aside><dl><dt>البلد</dt><dd>{s.country}</dd><dt>النوع</dt><dd>{s.genre}</dd>{s.year && <><dt>السنة</dt><dd>{s.year}</dd></>}<dt>المواسم</dt><dd>{seasons.length}</dd></dl></aside>
          <div className="eps" style={{ gridColumn: "1/-1" }}>
            <h2>الحلقات</h2>
            {!eps.length && <p className="mute">لم تُنشر حلقات بعد.</p>}
            {seasons.map((n) => (
              <div key={n}>
                {seasons.length > 1 && <h3>الموسم {n}</h3>}
                {eps.filter((e) => e.season_number === n).map((e) => (
                  <Link key={e.id} className="ep" href={`/watch/${e.id}`}>
                    <span className="n">{e.number}</span>
                    <span><b>{e.title}</b>{e.synopsis && <small>{e.synopsis}</small>}</span>
                    <span className="d">{subbed ? mins(e.duration_sec) : <span className="lock">للمشتركين</span>}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
