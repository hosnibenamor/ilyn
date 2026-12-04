import Poster from "@/components/Poster";
import { requireUser } from "@/lib/auth";
import { myList } from "@/lib/catalog";

export const metadata = { title: "قائمتي" };

export default async function MyList() {
  const u = await requireUser("/my-list");
  const items = await myList(u.id);
  return (
    <>
      <div className="vh"><h1>قائمتي</h1><p>المسلسلات التي حفظتها لتشاهدها لاحقاً.</p></div>
      {items.length ? <div className="grid">{items.map((s) => <Poster key={s.id} s={s} />)}</div>
        : <p className="empty">قائمتك فارغة. اضغط «أضف لقائمتي» في صفحة أي مسلسل.</p>}
    </>
  );
}
