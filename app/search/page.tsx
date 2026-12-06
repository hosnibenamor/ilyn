import Poster from "@/components/Poster";
import { searchSeries } from "@/lib/catalog";

export const metadata = { title: "بحث" };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const term = ((await searchParams).q ?? "").trim().slice(0, 80);
  const items = term ? await searchSeries(term) : [];
  return (
    <>
      <div className="vh"><h1>{term ? `نتائج «${term}»` : "بحث"}</h1><p>{term ? `${items.length} نتيجة` : "اكتب اسم مسلسل أو بلد أو نوع."}</p></div>
      {items.length ? <div className="grid">{items.map((s) => <Poster key={s.id} s={s} />)}</div>
        : term && <p className="empty">لا توجد نتائج. جرّب اسم بلد أو نوعاً مثل «كوميديا».</p>}
    </>
  );
}
