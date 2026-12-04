import { sceneSvg } from "@/lib/scene";

type S = { slug: string; scene: string; palette: string[]; poster_url?: string | null; backdrop_url?: string | null; title: string };

/** Uploaded artwork when present, otherwise the drawn scene. */
export default function Art({ s, kind, w, h, uid }: { s: S; kind: "poster" | "backdrop"; w: number; h: number; uid: string }) {
  const url = kind === "poster" ? s.poster_url : s.backdrop_url || s.poster_url;
  if (url) return <img src={url} alt="" loading="lazy" />;
  return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: sceneSvg(s, w, h, uid) }} />;
}
