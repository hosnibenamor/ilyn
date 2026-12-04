"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { one, q, tx } from "@/lib/db";
import { grantPeriod } from "@/lib/subscriptions";

export type AdminState = { error?: string; ok?: string } | undefined;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const url = z.string().trim().url().max(1000).or(z.literal("")).transform((v) => v || null);
const SeriesSchema = z.object({
  title: z.string().trim().min(1, "العنوان مطلوب").max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/, "الرابط: أحرف إنجليزية صغيرة وأرقام و - فقط"),
  description: z.string().trim().max(2000),
  origin: z.enum(["ly", "ar"]),
  country: z.string().trim().max(60),
  genre: z.string().trim().max(60),
  year: z.coerce.number().int().min(1950).max(2100).or(z.literal("").transform(() => null)),
  poster_url: url, backdrop_url: url,
  scene: z.enum(["city", "desert", "sea", "mountain", "night"]),
  c1: hex, c2: hex, c3: hex,
  rank: z.coerce.number().int().min(1).max(10).or(z.literal("").transform(() => null)),
});

function parseSeries(fd: FormData) {
  const raw = Object.fromEntries(["title", "slug", "description", "origin", "country", "genre", "year", "poster_url", "backdrop_url", "scene", "c1", "c2", "c3", "rank"].map((k) => [k, String(fd.get(k) ?? "")]));
  return SeriesSchema.safeParse(raw);
}
const flags = (fd: FormData) => [fd.get("is_featured") === "on", fd.get("is_new") === "on", fd.get("published") === "on"];

export async function createSeries(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const r = parseSeries(fd);
  if (!r.success) return { error: r.error.issues[0].message };
  const d = r.data;
  if (await one("SELECT 1 FROM series WHERE slug=$1", [d.slug])) return { error: "هذا الرابط مستخدم لمسلسل آخر." };
  const [f, n, p] = flags(fd);
  const s = await one<{ id: string }>(
    `INSERT INTO series (title, slug, description, origin, country, genre, year, poster_url, backdrop_url, scene, palette, rank, is_featured, is_new, published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
    [d.title, d.slug, d.description, d.origin, d.country, d.genre, d.year, d.poster_url, d.backdrop_url, d.scene, [d.c1, d.c2, d.c3], d.rank, f, n, p]);
  if (f) await q("UPDATE series SET is_featured=false WHERE id<>$1", [s!.id]);
  await q("INSERT INTO seasons (series_id, number) VALUES ($1, 1)", [s!.id]);
  revalidatePath("/", "layout");
  redirect(`/admin/series/${s!.id}`);
}

export async function updateSeries(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const id = String(fd.get("id"));
  const r = parseSeries(fd);
  if (!r.success) return { error: r.error.issues[0].message };
  const d = r.data;
  if (await one("SELECT 1 FROM series WHERE slug=$1 AND id<>$2", [d.slug, id])) return { error: "هذا الرابط مستخدم لمسلسل آخر." };
  const [f, n, p] = flags(fd);
  await q(
    `UPDATE series SET title=$2, slug=$3, description=$4, origin=$5, country=$6, genre=$7, year=$8, poster_url=$9, backdrop_url=$10,
       scene=$11, palette=$12, rank=$13, is_featured=$14, is_new=$15, published=$16 WHERE id=$1`,
    [id, d.title, d.slug, d.description, d.origin, d.country, d.genre, d.year, d.poster_url, d.backdrop_url, d.scene, [d.c1, d.c2, d.c3], d.rank, f, n, p]);
  if (f) await q("UPDATE series SET is_featured=false WHERE id<>$1", [id]);
  revalidatePath("/", "layout");
  return { ok: "تم الحفظ." };
}

export async function deleteSeries(fd: FormData) {
  await requireAdmin();
  await q("DELETE FROM series WHERE id=$1", [String(fd.get("id"))]);
  revalidatePath("/", "layout");
  redirect("/admin/series");
}

const EpisodeSchema = z.object({
  series_id: z.string().uuid(),
  season: z.coerce.number().int().min(1).max(50),
  number: z.coerce.number().int().min(1).max(500),
  title: z.string().trim().min(1, "عنوان الحلقة مطلوب").max(120),
  synopsis: z.string().trim().max(1000),
  video_url: url,
  duration_min: z.coerce.number().min(0).max(600).or(z.literal("").transform(() => 0)),
});

export async function saveEpisode(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin();
  const r = EpisodeSchema.safeParse(Object.fromEntries(["series_id", "season", "number", "title", "synopsis", "video_url", "duration_min"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!r.success) return { error: r.error.issues[0].message };
  const d = r.data;
  const season = await one<{ id: string }>(
    `INSERT INTO seasons (series_id, number) VALUES ($1,$2) ON CONFLICT (series_id, number) DO UPDATE SET number=EXCLUDED.number RETURNING id`, [d.series_id, d.season]);
  await q(
    `INSERT INTO episodes (season_id, number, title, synopsis, video_url, duration_sec, published) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (season_id, number) DO UPDATE SET title=EXCLUDED.title, synopsis=EXCLUDED.synopsis, video_url=EXCLUDED.video_url,
       duration_sec=CASE WHEN EXCLUDED.duration_sec>0 THEN EXCLUDED.duration_sec ELSE episodes.duration_sec END, published=EXCLUDED.published`,
    [season!.id, d.number, d.title, d.synopsis, d.video_url, Math.round(d.duration_min * 60), fd.get("published") === "on"]);
  revalidatePath("/", "layout");
  return { ok: `تم حفظ الحلقة ${d.number} من الموسم ${d.season}.` };
}

export async function deleteEpisode(fd: FormData) {
  await requireAdmin();
  await q("DELETE FROM episodes WHERE id=$1", [String(fd.get("id"))]);
  revalidatePath("/", "layout");
}

export async function grantDays(fd: FormData) {
  await requireAdmin();
  const user = String(fd.get("user")), plan = String(fd.get("plan")), days = Math.min(400, Math.max(1, Number(fd.get("days")) || 0));
  await tx((c) => grantPeriod(c, user, plan, days));
  revalidatePath("/admin/users");
}
