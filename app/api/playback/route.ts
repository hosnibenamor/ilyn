import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { getEpisode } from "@/lib/catalog";
import { one } from "@/lib/db";
import { claimStream } from "@/lib/streams";
import { getSubscription } from "@/lib/subscriptions";

const Body = z.object({ episodeId: z.string().uuid(), deviceId: z.string().min(8).max(64) });

/** Hands the video URL only to a signed-in subscriber with a free screen. */
export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const sub = await getSubscription(u.id);
  if (!sub?.active) return NextResponse.json({ error: "subscription" }, { status: 402 });
  const ep = await getEpisode(b.data.episodeId);
  if (!ep) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!ep.video_url) return NextResponse.json({ error: "no_video" }, { status: 409 });
  if (!(await claimStream(u.id, b.data.deviceId, ep.id, sub.max_streams)))
    return NextResponse.json({ error: "too_many_streams", max: sub.max_streams }, { status: 429 });
  const pr = await one<{ position_sec: number }>("SELECT position_sec FROM watch_progress WHERE user_id=$1 AND episode_id=$2", [u.id, ep.id]);
  const pos = pr && ep.duration_sec && pr.position_sec < ep.duration_sec - 30 ? pr.position_sec : 0;
  return NextResponse.json({ url: ep.video_url, position: pos });
}
