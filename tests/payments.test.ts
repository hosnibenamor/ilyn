import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { one, pool, q } from "../lib/db";
import { confirmOtp, handleCallback, markPaid, PaymentError, startPayment } from "../lib/payments";
import { MOCK_OTP, sign } from "../lib/payments/providers";
import { getSubscription } from "../lib/subscriptions";

let user: string;
const DAY = 864e5;

beforeEach(async () => {
  await q("DELETE FROM users");
  user = (await one<{ id: string }>("INSERT INTO users (name,email,password_hash) VALUES ('سارة','s@x.ly','x') RETURNING id"))!.id;
});
afterAll(() => pool.end());

const daysLeft = async () => {
  const s = await getSubscription(user);
  return Math.round((+new Date(s!.current_period_end) - Date.now()) / DAY);
};

describe("carrier billing (Libyana / Al-Madar)", () => {
  it("activates a monthly subscription after the right SMS code", async () => {
    const r = await startPayment(user, "monthly", "libyana", "0912345678");
    expect(r.next).toBe("otp");
    await confirmOtp(user, r.paymentId, MOCK_OTP);
    const s = await getSubscription(user);
    expect(s?.active).toBe(true);
    expect(s?.plan_code).toBe("monthly");
    expect(await daysLeft()).toBe(30);
    const p = await one<{ status: string; amount_dirham: number; phone: string }>("SELECT status, amount_dirham, phone FROM payments WHERE id=$1", [r.paymentId]);
    expect(p).toMatchObject({ status: "paid", amount_dirham: 25000, phone: "218912345678" });
  });

  it("rejects a number from the other operator", async () => {
    await expect(startPayment(user, "monthly", "libyana", "0921234567")).rejects.toThrow(/091 أو 094/);
    await expect(startPayment(user, "monthly", "almadar", "0941234567")).rejects.toThrow(/092 أو 095/);
  });

  it("locks the payment after 5 wrong codes", async () => {
    const r = await startPayment(user, "yearly", "almadar", "0951234567");
    for (let i = 0; i < 4; i++) await expect(confirmOtp(user, r.paymentId, "000000")).rejects.toThrow(/غير صحيح/);
    await expect(confirmOtp(user, r.paymentId, "000000")).rejects.toThrow(/عدد المحاولات/);
    await expect(confirmOtp(user, r.paymentId, MOCK_OTP)).rejects.toThrow(PaymentError);
    expect(await getSubscription(user)).toBeNull();
  });

  it("refuses another user's payment", async () => {
    const r = await startPayment(user, "monthly", "libyana", "0912345678");
    const other = (await one<{ id: string }>("INSERT INTO users (name,email,password_hash) VALUES ('علي','a@x.ly','x') RETURNING id"))!.id;
    await expect(confirmOtp(other, r.paymentId, MOCK_OTP)).rejects.toThrow(PaymentError);
  });
});

describe("card gateway", () => {
  it("credits only a correctly signed approval", async () => {
    const r = await startPayment(user, "yearly", "card");
    expect(r.next).toBe("redirect");
    const forged = new URLSearchParams({ payment: r.paymentId, result: "approved", sig: "0".repeat(64) });
    expect(await handleCallback("card", forged)).toBeNull();
    expect(await getSubscription(user)).toBeNull();
    const good = new URLSearchParams({ payment: r.paymentId, result: "approved", sig: sign(`${r.paymentId}|approved`) });
    expect((await handleCallback("card", good))?.status).toBe("paid");
    expect(await daysLeft()).toBe(365);
  });

  it("does not credit twice when the gateway calls back twice", async () => {
    const r = await startPayment(user, "monthly", "card");
    const good = new URLSearchParams({ payment: r.paymentId, result: "approved", sig: sign(`${r.paymentId}|approved`) });
    await handleCallback("card", good);
    await handleCallback("card", good);
    expect(await daysLeft()).toBe(30);
  });

  it("marks a declined card as failed", async () => {
    const r = await startPayment(user, "monthly", "card");
    await handleCallback("card", new URLSearchParams({ payment: r.paymentId, result: "declined", sig: sign(`${r.paymentId}|declined`) }));
    expect((await one<{ status: string }>("SELECT status FROM payments WHERE id=$1", [r.paymentId]))?.status).toBe("failed");
    await expect(markPaid(r.paymentId)).rejects.toThrow(PaymentError);
  });
});

describe("renewals", () => {
  it("adds a new period to the days still left, and switches plan", async () => {
    const a = await startPayment(user, "monthly", "libyana", "0912345678");
    await confirmOtp(user, a.paymentId, MOCK_OTP);
    const b = await startPayment(user, "yearly", "libyana", "0912345678");
    await confirmOtp(user, b.paymentId, MOCK_OTP);
    expect(await daysLeft()).toBe(395);
    expect((await getSubscription(user))?.plan_code).toBe("yearly");
  });

  it("starts from today when the old subscription has expired", async () => {
    await q("INSERT INTO subscriptions (user_id, plan_code, current_period_start, current_period_end) VALUES ($1,'monthly', now()-interval '60 days', now()-interval '30 days')", [user]);
    expect((await getSubscription(user))?.active).toBe(false);
    const r = await startPayment(user, "monthly", "almadar", "0921234567");
    await confirmOtp(user, r.paymentId, MOCK_OTP);
    expect(await daysLeft()).toBe(30);
  });
});
