"use client";
import { useActionState } from "react";
import type { Series } from "@/lib/catalog";
import { createSeries, saveEpisode, updateSeries, type AdminState } from "./actions";

const Msg = ({ s }: { s: AdminState }) => <div className={s?.ok ? "ok" : "err"} role="status" style={{ minHeight: 24, marginTop: 8 }}>{s?.error ?? s?.ok}</div>;

export function SeriesForm({ s }: { s?: Series }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(s ? updateSeries : createSeries, undefined);
  const pal = s?.palette ?? ["#ffb36b", "#b8452f", "#3a1414"];
  return (
    <form action={action} className="panel">
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="f2">
        <div><label htmlFor="title">العنوان</label><input className="in" id="title" name="title" defaultValue={s?.title} required /></div>
        <div><label htmlFor="slug">الرابط (بالإنجليزية)</label><input className="in" id="slug" name="slug" dir="ltr" defaultValue={s?.slug} placeholder="rih-al-qibli" required /></div>
      </div>
      <label htmlFor="description">القصة</label><textarea className="in" id="description" name="description" defaultValue={s?.description} />
      <div className="f2">
        <div><label htmlFor="origin">القسم</label><select className="in" id="origin" name="origin" defaultValue={s?.origin ?? "ly"}><option value="ly">دراما ليبية</option><option value="ar">دراما عربية</option></select></div>
        <div><label htmlFor="country">البلد</label><input className="in" id="country" name="country" defaultValue={s?.country ?? "ليبيا"} /></div>
        <div><label htmlFor="genre">النوع</label><input className="in" id="genre" name="genre" defaultValue={s?.genre} placeholder="اجتماعي، كوميديا…" /></div>
        <div><label htmlFor="year">السنة</label><input className="in" id="year" name="year" inputMode="numeric" defaultValue={s?.year ?? ""} /></div>
      </div>
      <div className="f2">
        <div><label htmlFor="poster_url">رابط الملصق (عمودي 2:3)</label><input className="in" id="poster_url" name="poster_url" dir="ltr" defaultValue={s?.poster_url ?? ""} placeholder="https://" /></div>
        <div><label htmlFor="backdrop_url">رابط الخلفية (عريضة 16:9)</label><input className="in" id="backdrop_url" name="backdrop_url" dir="ltr" defaultValue={s?.backdrop_url ?? ""} placeholder="https://" /></div>
      </div>
      <p className="small mute" style={{ margin: "6px 0 0" }}>بدون صور، يرسم الموقع مشهداً بالألوان والنوع التاليين:</p>
      <div className="f2">
        <div><label htmlFor="scene">المشهد</label><select className="in" id="scene" name="scene" defaultValue={s?.scene ?? "city"}>
          <option value="city">مدينة قديمة</option><option value="desert">صحراء ونخيل</option><option value="sea">بحر وميناء</option><option value="mountain">جبل</option><option value="night">ليل</option></select></div>
        <div><label>الألوان (الأفق، الوسط، السماء)</label><div className="acts">
          {[0, 1, 2].map((i) => <input key={i} type="color" name={`c${i + 1}`} defaultValue={pal[i]} aria-label={`لون ${i + 1}`} style={{ width: 56, height: 44, border: 0, background: "none" }} />)}</div></div>
        <div><label htmlFor="rank">ترتيب في الأكثر مشاهدة (1-10)</label><input className="in" id="rank" name="rank" inputMode="numeric" defaultValue={s?.rank ?? ""} /></div>
      </div>
      <div className="acts" style={{ marginTop: 10 }}>
        <label className="chk"><input type="checkbox" name="published" defaultChecked={s?.published ?? false} />منشور</label>
        <label className="chk"><input type="checkbox" name="is_featured" defaultChecked={s?.is_featured} />في واجهة الصفحة الرئيسية</label>
        <label className="chk"><input type="checkbox" name="is_new" defaultChecked={s?.is_new} />شارة «جديد»</label>
      </div>
      <Msg s={state} />
      <button className="btn pri" disabled={pending}>{pending ? "جارٍ الحفظ…" : s ? "حفظ التعديلات" : "إنشاء المسلسل"}</button>
    </form>
  );
}

export function EpisodeForm({ seriesId, nextSeason, nextNumber }: { seriesId: string; nextSeason: number; nextNumber: number }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(saveEpisode, undefined);
  return (
    <form action={action} className="panel">
      <h2 style={{ fontSize: 26 }}>إضافة أو تعديل حلقة</h2>
      <p className="small mute" style={{ margin: "4px 0 0" }}>نفس الموسم ورقم الحلقة يحدّث الحلقة الموجودة.</p>
      <input type="hidden" name="series_id" value={seriesId} />
      <div className="f2">
        <div><label htmlFor="season">الموسم</label><input className="in" id="season" name="season" inputMode="numeric" defaultValue={nextSeason} required /></div>
        <div><label htmlFor="number">رقم الحلقة</label><input className="in" id="number" name="number" inputMode="numeric" defaultValue={nextNumber} key={nextNumber} required /></div>
        <div><label htmlFor="duration_min">المدة بالدقائق</label><input className="in" id="duration_min" name="duration_min" inputMode="decimal" placeholder="تُحسب تلقائياً عند أول مشاهدة" /></div>
      </div>
      <label htmlFor="etitle">عنوان الحلقة</label><input className="in" id="etitle" name="title" required />
      <label htmlFor="synopsis">ملخص قصير</label><input className="in" id="synopsis" name="synopsis" />
      <label htmlFor="video_url">رابط الفيديو (HLS .m3u8 أو MP4)</label>
      <input className="in" id="video_url" name="video_url" dir="ltr" placeholder="https://…/playlist.m3u8" />
      <label className="chk"><input type="checkbox" name="published" defaultChecked />منشورة</label>
      <Msg s={state} />
      <button className="btn pri" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ الحلقة"}</button>
    </form>
  );
}
