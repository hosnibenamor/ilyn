import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { claimStream, releaseStream } from "@/lib/streams";
import { getSubscription } from "@/lib/subscriptions";

const Body = z.object({
  episodeId: z.string().uuid(),
  deviceId: z.string().min(8).max(64),
  position: z.number().min(0).max(60 * 60 * 6),
  duration: z.number().min(0).max(60 * 60 * 6).optional(),
  ended: z.boolean().optional(),
});

/** Heartbeat from the player: saves the position and keeps the screen claimed. */
export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "login" }, { status: 401 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const { episodeId, deviceId, position, duration, ended } = b.data;
  await q(
    `INSERT INTO watch_progress (user_id, episode_id, position_sec) VALUES ($1,$2,$3)
     ON CONFLICT (user_id, episode_id) DO UPDATE SET position_sec=EXCLUDED.position_sec, updated_at=now()`,
    [u.id, episodeId, Math.floor(position)],
  );
  if (duration) await q("UPDATE episodes SET duration_sec=$2 WHERE id=$1 AND duration_sec=0", [episodeId, Math.round(duration)]);
  if (ended) { await releaseStream(u.id, deviceId); return NextResponse.json({ ok: true }); }
  const sub = await getSubscription(u.id);
  if (!sub?.active) return NextResponse.json({ error: "subscription" }, { status: 402 });
  if (!(await claimStream(u.id, deviceId, episodeId, sub.max_streams)))
    return NextResponse.json({ error: "too_many_streams" }, { status: 429 });
  return NextResponse.json({ ok: true });
}
