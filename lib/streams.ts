import { one, q } from "./db";

/** A device counts as watching while it has sent a heartbeat in this window. */
export const STREAM_WINDOW_SEC = 90;

/**
 * Claims a screen for this device. Returns false when the account already has
 * as many other devices watching as its plan allows.
 */
export async function claimStream(userId: string, deviceId: string, episodeId: string, maxStreams: number) {
  const others = await one<{ n: number }>(
    `SELECT count(*)::int AS n FROM stream_sessions
     WHERE user_id=$1 AND device_id<>$2 AND last_seen > now() - make_interval(secs => $3)`,
    [userId, deviceId, STREAM_WINDOW_SEC],
  );
  if ((others?.n ?? 0) >= maxStreams) return false;
  await q(
    `INSERT INTO stream_sessions (user_id, device_id, episode_id, last_seen) VALUES ($1,$2,$3,now())
     ON CONFLICT (user_id, device_id) DO UPDATE SET episode_id=EXCLUDED.episode_id, last_seen=now()`,
    [userId, deviceId, episodeId],
  );
  return true;
}

export const releaseStream = (userId: string, deviceId: string) =>
  q("DELETE FROM stream_sessions WHERE user_id=$1 AND device_id=$2", [userId, deviceId]);
