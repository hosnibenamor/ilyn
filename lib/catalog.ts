import { one, q } from "./db";

export type Series = {
  id: string; slug: string; title: string; description: string; origin: "ly" | "ar";
  country: string; genre: string; year: number | null; poster_url: string | null; backdrop_url: string | null;
  scene: string; palette: string[]; is_featured: boolean; is_new: boolean; rank: number | null; published: boolean;
  episode_count?: number;
};
export type Episode = {
  id: string; season_id: string; number: number; title: string; synopsis: string;
  duration_sec: number; video_url: string | null; published: boolean; season_number: number;
};

const COLS = `s.*, (SELECT count(*)::int FROM episodes e JOIN seasons se ON se.id=e.season_id WHERE se.series_id=s.id AND e.published) AS episode_count`;

export const listSeries = (where = "TRUE", params: unknown[] = [], order = "s.created_at DESC") =>
  q<Series>(`SELECT ${COLS} FROM series s WHERE s.published AND (${where}) ORDER BY ${order}`, params);

export const getFeatured = () =>
  one<Series>(`SELECT ${COLS} FROM series s WHERE s.published ORDER BY s.is_featured DESC, s.created_at DESC LIMIT 1`);

export const getSeriesBySlug = (slug: string, includeDraft = false) =>
  one<Series>(`SELECT ${COLS} FROM series s WHERE s.slug=$1 ${includeDraft ? "" : "AND s.published"}`, [slug]);

export const searchSeries = (term: string) =>
  listSeries("s.title ILIKE $1 OR s.genre ILIKE $1 OR s.country ILIKE $1 OR s.description ILIKE $1", [`%${term.replace(/[%_\\]/g, "\\$&")}%`]);

export const getEpisodes = (seriesId: string, includeDraft = false) =>
  q<Episode>(
    `SELECT e.*, se.number AS season_number FROM episodes e JOIN seasons se ON se.id=e.season_id
     WHERE se.series_id=$1 ${includeDraft ? "" : "AND e.published"} ORDER BY se.number, e.number`,
    [seriesId],
  );

export const getEpisode = (id: string) =>
  one<Episode & { series_id: string; slug: string; series_title: string; scene: string; palette: string[] }>(
    `SELECT e.*, se.number AS season_number, s.id AS series_id, s.slug, s.title AS series_title, s.scene, s.palette
     FROM episodes e JOIN seasons se ON se.id=e.season_id JOIN series s ON s.id=se.series_id
     WHERE e.id=$1 AND e.published AND s.published`,
    [id],
  );

export const nextEpisode = (seriesId: string, season: number, number: number) =>
  one<{ id: string }>(
    `SELECT e.id FROM episodes e JOIN seasons se ON se.id=e.season_id
     WHERE se.series_id=$1 AND e.published AND (se.number, e.number) > ($2, $3) ORDER BY se.number, e.number LIMIT 1`,
    [seriesId, season, number],
  );

/** Last episode touched per series, newest first: drives "continue watching". */
export const continueWatching = (userId: string) =>
  q<Series & { episode_id: string; ep_number: number; season_number: number; position_sec: number; duration_sec: number }>(
    `SELECT DISTINCT ON (s.id) s.*, e.id AS episode_id, e.number AS ep_number, se.number AS season_number,
            w.position_sec, e.duration_sec, w.updated_at
     FROM watch_progress w JOIN episodes e ON e.id=w.episode_id JOIN seasons se ON se.id=e.season_id JOIN series s ON s.id=se.series_id
     WHERE w.user_id=$1 AND s.published ORDER BY s.id, w.updated_at DESC`,
    [userId],
  ).then((r) => r.sort((a, b) => +new Date((b as any).updated_at) - +new Date((a as any).updated_at)).slice(0, 12));

export const myList = (userId: string) =>
  listSeries("s.id IN (SELECT series_id FROM my_list WHERE user_id=$1)", [userId]);

export const inMyList = async (userId: string, seriesId: string) =>
  !!(await one("SELECT 1 FROM my_list WHERE user_id=$1 AND series_id=$2", [userId, seriesId]));
