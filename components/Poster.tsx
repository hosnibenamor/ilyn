import Link from "next/link";
import type { Series } from "@/lib/catalog";
import Art from "./Art";
import { Play } from "./icons";

export default function Poster({ s, progress, sub, href }: { s: Series; progress?: number; sub?: string; href?: string }) {
  return (
    <Link className="pc" href={href ?? `/series/${s.slug}`}>
      <div className="po">
        <Art s={s} kind="poster" w={200} h={300} uid={s.id.slice(0, 8)} />
        {s.is_new && <i>جديد</i>}
        <b>{s.title}</b>
        <span className="pp"><Play /></span>
      </div>
      {progress !== undefined && <div className="bar"><span style={{ width: `${Math.min(100, progress * 100)}%` }} /></div>}
      <small>{sub ?? `${s.country} · ${s.genre}`}</small>
    </Link>
  );
}

export function Row({ title, items, top, more }: { title: React.ReactNode; items: React.ReactNode[]; top?: boolean; more?: string }) {
  if (!items.length) return null;
  return (
    <section className="row">
      <div className="rh"><h2>{title}</h2>{more && <Link href={more}>عرض الكل</Link>}</div>
      <div className="strip">
        {items.map((it, i) => top ? <div className="top" key={i}><em>{i + 1}</em>{it}</div> : <div key={i}>{it}</div>)}
      </div>
    </section>
  );
}
