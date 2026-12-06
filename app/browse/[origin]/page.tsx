import { notFound } from "next/navigation";
import Poster from "@/components/Poster";
import { listSeries } from "@/lib/catalog";

const INFO = {
  ly: { h: "دراما ليبية", p: "من طرابلس وبنغازي إلى غدامس والجبل الأخضر: أعمال بلهجتنا وحكايات من أرضنا." },
  ar: { h: "دراما عربية", p: "أفضل المسلسلات من مصر والشام والمغرب العربي والخليج." },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ origin: string }> }) {
  const { origin } = await params;
  return { title: INFO[origin as keyof typeof INFO]?.h };
}

export default async function Browse({ params }: { params: Promise<{ origin: string }> }) {
  const { origin } = await params;
  const info = INFO[origin as keyof typeof INFO];
  if (!info) notFound();
  const items = await listSeries("s.origin=$1", [origin]);
  return (
    <>
      <div className="vh"><h1>{info.h}</h1><p>{info.p}</p></div>
      {items.length ? <div className="grid">{items.map((s) => <Poster key={s.id} s={s} />)}</div> : <p className="empty">لا توجد مسلسلات منشورة بعد.</p>}
    </>
  );
}
