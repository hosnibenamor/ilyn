import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { one, pool, q } from "../lib/db";
import { claimStream, releaseStream } from "../lib/streams";

let user: string, ep: string;
beforeAll(async () => {
  await q("DELETE FROM users"); await q("DELETE FROM series");
  user = (await one<{ id: string }>("INSERT INTO users (name,email,password_hash) VALUES ('م','m@x.ly','x') RETURNING id"))!.id;
  const s = (await one<{ id: string }>("INSERT INTO series (slug,title,origin) VALUES ('t','t','ly') RETURNING id"))!.id;
  const se = (await one<{ id: string }>("INSERT INTO seasons (series_id,number) VALUES ($1,1) RETURNING id", [s]))!.id;
  ep = (await one<{ id: string }>("INSERT INTO episodes (season_id,number,title) VALUES ($1,1,'x') RETURNING id", [se]))!.id;
});
afterAll(() => pool.end());

describe("screen limit", () => {
  it("allows up to the plan's screens, then refuses a new device", async () => {
    expect(await claimStream(user, "device-aaaa", ep, 2)).toBe(true);
    expect(await claimStream(user, "device-bbbb", ep, 2)).toBe(true);
    expect(await claimStream(user, "device-cccc", ep, 2)).toBe(false);
    expect(await claimStream(user, "device-aaaa", ep, 2)).toBe(true); // same device keeps its screen
  });
  it("frees a screen when a device stops or goes quiet", async () => {
    await releaseStream(user, "device-aaaa");
    expect(await claimStream(user, "device-cccc", ep, 2)).toBe(true);
    await q("UPDATE stream_sessions SET last_seen = now() - interval '5 minutes' WHERE device_id='device-bbbb'");
    expect(await claimStream(user, "device-dddd", ep, 2)).toBe(true);
  });
});
