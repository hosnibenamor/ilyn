import type { PoolClient } from "pg";
import { one, q } from "./db";

export type Subscription = {
  plan_code: "monthly" | "yearly";
  plan_name: string;
  max_streams: number;
  current_period_start: Date;
  current_period_end: Date;
  cancel_at_period_end: boolean;
  active: boolean;
};

export const getSubscription = (userId: string) =>
  one<Subscription>(
    `SELECT s.plan_code, p.name AS plan_name, p.max_streams, s.current_period_start, s.current_period_end,
            s.cancel_at_period_end, (s.current_period_end > now()) AS active
     FROM subscriptions s JOIN plans p ON p.code=s.plan_code WHERE s.user_id=$1`,
    [userId],
  );

export async function hasActiveSubscription(userId: string) {
  const s = await getSubscription(userId);
  return !!s?.active;
}

/**
 * Grants a paid period. If the user still has time left, the new period is
 * appended to it (and the plan switches to the one just paid for), so nobody
 * loses days they already paid for.
 */
export async function grantPeriod(c: PoolClient, userId: string, planCode: string, days: number) {
  await c.query(
    `INSERT INTO subscriptions (user_id, plan_code, current_period_start, current_period_end)
     VALUES ($1, $2, now(), now() + make_interval(days => $3))
     ON CONFLICT (user_id) DO UPDATE SET
       plan_code = EXCLUDED.plan_code,
       current_period_start = CASE WHEN subscriptions.current_period_end > now() THEN subscriptions.current_period_start ELSE now() END,
       current_period_end = GREATEST(subscriptions.current_period_end, now()) + make_interval(days => $3),
       cancel_at_period_end = false,
       updated_at = now()`,
    [userId, planCode, days],
  );
}

export const setCancelAtPeriodEnd = (userId: string, cancel: boolean) =>
  q("UPDATE subscriptions SET cancel_at_period_end=$2, updated_at=now() WHERE user_id=$1", [userId, cancel]);
