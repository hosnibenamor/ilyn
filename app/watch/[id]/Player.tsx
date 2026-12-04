"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Back, Pause, Play } from "@/components/icons";

type Props = { episodeId: string; title: string; subtitle: string; backHref: string; nextHref: string | null };

function deviceId() {
  try {
    let id = localStorage.getItem("ilyn_device");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("ilyn_device", id); }
    return id;
  } catch { return "nostorage-" + Math.random().toString(36).slice(2, 12); }
}
const fmt = (t: number) => {
  t = Math.max(0, Math.floor(t || 0));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(s).padStart(2, "0")}`;
};
const MSG: Record<string, string> = {
  too_many_streams: "وصلت للحد الأقصى من الشاشات في باقتك. أغلق المشاهدة على جهاز آخر ثم حاول بعد دقيقة.",
  subscription: "انتهى اشتراكك. جدّده لتكمل المشاهدة.",
  no_video: "هذه الحلقة غير متاحة بعد.",
  login: "سجّل الدخول لتكمل المشاهدة.",
  error: "تعذّر تشغيل الحلقة. تحقق من اتصالك وحاول مجدداً.",
};

export default function Player({ episodeId, title, subtitle, backHref, nextHref }: Props) {
  const v = useRef<HTMLVideoElement>(null);
  const dev = useRef("");
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [idle, setIdle] = useState(false);

  const report = useCallback(async (ended = false) => {
    const el = v.current;
    if (!el || !dev.current) return;
    const body = JSON.stringify({ episodeId, deviceId: dev.current, position: el.currentTime || 0, duration: isFinite(el.duration) ? el.duration : undefined, ended });
    const r = await fetch("/api/progress", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => null);
    if (r && !r.ok && !ended) {
      const j = await r.json().catch(() => ({}));
      if (j.error === "too_many_streams" || j.error === "subscription") { el.pause(); setErr(j.error); }
    }
  }, [episodeId]);

  useEffect(() => {
    dev.current = deviceId();
    let hls: { destroy(): void } | null = null, dead = false;
    (async () => {
      const r = await fetch("/api/playback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ episodeId, deviceId: dev.current }) }).catch(() => null);
      const j = r ? await r.json().catch(() => ({})) : { error: "error" };
      if (dead) return;
      if (!r?.ok) return setErr(j.error in MSG ? j.error : "error");
      const el = v.current!;
      if (j.url.includes(".m3u8") && !el.canPlayType("application/vnd.apple.mpegurl")) {
        const Hls = (await import("hls.js")).default;
        if (Hls.isSupported()) { const h = new Hls(); h.loadSource(j.url); h.attachMedia(el); hls = h; }
        else el.src = j.url;
      } else el.src = j.url;
      el.addEventListener("loadedmetadata", () => { if (j.position) el.currentTime = j.position; el.play().catch(() => {}); }, { once: true });
      el.addEventListener("playing", () => setTimeout(() => report(), 2000), { once: true }); // show up in "continue watching" quickly
    })();
    const hb = setInterval(() => { if (!v.current?.paused) report(); }, 15000);
    const leave = () => report();
    addEventListener("pagehide", leave);
    return () => { dead = true; clearInterval(hb); removeEventListener("pagehide", leave); report(); hls?.destroy(); };
  }, [episodeId, report]);

  useEffect(() => {
    let h: ReturnType<typeof setTimeout>;
    const wake = () => { setIdle(false); clearTimeout(h); h = setTimeout(() => setIdle(!v.current?.paused), 3000); };
    const key = (e: KeyboardEvent) => {
      const el = v.current; if (!el) return;
      if (e.key === " " || e.key === "k") { e.preventDefault(); el.paused ? el.play() : el.pause(); }
      if (e.key === "ArrowRight") el.currentTime -= 10; // RTL: right goes back
      if (e.key === "ArrowLeft") el.currentTime += 10;
      if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
      wake();
    };
    addEventListener("mousemove", wake); addEventListener("touchstart", wake); addEventListener("keydown", key);
    wake();
    return () => { clearTimeout(h); removeEventListener("mousemove", wake); removeEventListener("touchstart", wake); removeEventListener("keydown", key); };
  }, []);

  const el = v.current;
  return (
    <div className={`player ${idle && playing ? "idle" : ""}`}>
      <video ref={v} playsInline onClick={() => (el?.paused ? el.play() : el?.pause())}
        onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); report(); }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onDurationChange={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => { report(true); if (nextHref) router.push(nextHref); }} />
      <div className="ptop">
        <div><h1>{title}</h1><small style={{ color: "#ddd" }}>{subtitle}</small></div>
        <Link className="rb" href={backHref} aria-label="رجوع"><Back /></Link>
      </div>
      {err && <div className="pmsg"><div><p style={{ marginTop: 0 }}>{MSG[err]}</p>
        <div className="acts" style={{ justifyContent: "center" }}>
          {err === "subscription" ? <Link className="btn pri" href="/plans">جدّد الاشتراك</Link> : <button className="btn pri" onClick={() => location.reload()}>حاول مجدداً</button>}
          <Link className="btn sec" href={backHref}>رجوع</Link></div></div></div>}
      <div className="pbot">
        <input className="seek" type="range" min={0} max={dur || 0} step={1} value={t} aria-label="التقدم"
          onChange={(e) => { if (el) el.currentTime = +e.target.value; }} />
        <div className="pc2">
          <button className="rb" aria-label={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => (el?.paused ? el.play() : el?.pause())}>{playing ? <Pause /> : <Play />}</button>
          <button className="rb" aria-label="رجوع 10 ثوانٍ" onClick={() => el && (el.currentTime -= 10)}>10-</button>
          <button className="rb" aria-label="تقديم 10 ثوانٍ" onClick={() => el && (el.currentTime += 10)}>10+</button>
          <span className="t">{fmt(t)} / {fmt(dur)}</span>
          <span style={{ marginInlineStart: "auto" }} className="acts">
            {nextHref && <Link className="btn sec" href={nextHref}>الحلقة التالية</Link>}
            <button className="rb" aria-label="ملء الشاشة" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))}>⛶</button>
          </span>
        </div>
      </div>
    </div>
  );
}
