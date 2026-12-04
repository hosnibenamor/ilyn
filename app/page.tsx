import Link from "next/link";
import Art from "@/components/Art";
import Poster, { Row } from "@/components/Poster";
import { Eq, Info, Play } from "@/components/icons";
import Motes from "@/components/Motes";
import PlansGrid from "@/components/PlansGrid";
import { getUser } from "@/lib/auth";
import { continueWatching, getFeatured, listSeries } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [u, f, top, ly, ar, fresh] = await Promise.all([
    getUser(),
    getFeatured(),
    listSeries("s.rank IS NOT NULL", [], "s.rank"),
    listSeries("s.origin='ly'"),
    listSeries("s.origin='ar'"),
    listSeries("s.is_new"),
  ]);
  const cont = u ? await continueWatching(u.id) : [];

  return (
    <>
      {f ? (
        <section className="hero">
          <div className="art live"><Art s={f} kind="backdrop" w={1400} h={620} uid="hero" /></div>
          <Motes />
          <div className="hcap">
            <span className="tag">{f.origin === "ly" ? "حصرياً على إيلين" : "الآن على إيلين"}</span>
            <h1>{f.title}</h1>
            <div className="meta">{f.year && <span>{f.year}</span>}<span>{f.genre}</span><span>{f.episode_count} حلقة</span><span>{f.country}</span></div>
            <p>{f.description}</p>
            <div className="acts">
              <Link className="btn pri pulse" href={`/series/${f.slug}#play`}><Play />شاهد الآن</Link>
              <Link className="btn sec" href={`/series/${f.slug}`}><Info />التفاصيل</Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="vh"><h1>أهلاً بك في إيلين</h1><p>لم تُنشر مسلسلات بعد. أضفها من لوحة الإدارة.</p></div>
      )}
      <Row title={<>أكمل المشاهدة<Eq /></>} items={cont.map((c) => (
        <Poster key={c.id} s={c} href={`/watch/${c.episode_id}`} progress={c.duration_sec ? c.position_sec / c.duration_sec : 0}
          sub={`الموسم ${c.season_number} · الحلقة ${c.ep_number}`} />
      ))} />
      <Row title="الأكثر مشاهدة هذا الأسبوع" top items={top.slice(0, 10).map((s) => <Poster key={s.id} s={s} />)} />
      <Row title="دراما ليبية" more="/browse/ly" items={ly.map((s) => <Poster key={s.id} s={s} />)} />
      <Row title="جديد إيلين" items={fresh.map((s) => <Poster key={s.id} s={s} />)} />
      <Row title="دراما عربية" more="/browse/ar" items={ar.map((s) => <Poster key={s.id} s={s} />)} />
      <section className="band plansband" id="plans">
        <div className="wrap">
          <div className="ph"><h2>اشترك واستمتع بكل الدراما</h2>
            <p>كل المسلسلات بلا إعلانات على الهاتف والتلفاز والحاسوب. ادفع من رصيد ليبيانا أو المدار أو ببطاقتك المصرفية، وألغِ متى شئت.</p></div>
          <PlansGrid />
        </div>
      </section>
    </>
  );
}
