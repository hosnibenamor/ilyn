import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type ProviderId = "libyana" | "almadar" | "card";

export type PaymentRow = {
  id: string;
  user_id: string;
  plan_code: string;
  amount_dirham: number;
  provider: ProviderId;
  status: string;
  phone: string | null;
  provider_ref: string | null;
  attempts: number;
  meta: Record<string, unknown>;
  created_at: Date;
};

export type StartResult = { kind: "otp"; providerRef: string } | { kind: "redirect"; url: string; providerRef: string };
export type CallbackResult = { paymentId: string; status: "paid" | "failed"; providerRef?: string };

export interface PaymentProvider {
  id: ProviderId;
  /** Begins a charge: carrier billing sends an SMS code, cards redirect to the gateway's page. */
  start(p: PaymentRow): Promise<StartResult>;
  /** Carrier billing only: checks the SMS code the subscriber typed. */
  confirmOtp?(p: PaymentRow, otp: string): Promise<"paid" | "invalid" | "failed">;
  /** Card gateway only: verifies the gateway's return/notification request. */
  verifyCallback?(params: URLSearchParams): Promise<CallbackResult | null>;
}

export class ProviderNotConfigured extends Error {
  constructor(id: ProviderId) {
    super(`payment provider "${id}" is not configured for live mode`);
  }
}

const secret = () => process.env.APP_SECRET || "dev-secret-not-for-production";
export const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("hex");
export function verifySig(data: string, sig: string | null) {
  if (!sig) return false;
  const a = Buffer.from(sign(data)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* ---------- Development providers: no money moves ---------- */

/** In mock mode the SMS code is always 123456. */
export const MOCK_OTP = "123456";

const mockCarrier = (id: "libyana" | "almadar"): PaymentProvider => ({
  id,
  async start() {
    return { kind: "otp", providerRef: `mock-${id}-${randomBytes(6).toString("hex")}` };
  },
  async confirmOtp(_p, otp) {
    return otp === MOCK_OTP ? "paid" : "invalid";
  },
});

const mockCard: PaymentProvider = {
  id: "card",
  async start(p) {
    const ref = `mock-card-${randomBytes(6).toString("hex")}`;
    const url = `/checkout/gateway?payment=${p.id}&sig=${sign(p.id)}`;
    return { kind: "redirect", url, providerRef: ref };
  },
  async verifyCallback(params) {
    const id = params.get("payment"), result = params.get("result");
    if (!id || (result !== "approved" && result !== "declined")) return null;
    if (!verifySig(`${id}|${result}`, params.get("sig"))) return null;
    return { paymentId: id, status: result === "approved" ? "paid" : "failed" };
  },
};

/* ---------- Live providers ----------
 * Each operator and the local card switch hand over their API documentation
 * only with a signed merchant contract. Until then these refuse to run, so a
 * misconfigured server can never pretend a payment went through.
 * See docs/payments.md for what each integration needs.
 */
const live = (id: ProviderId, envKeys: string[]): PaymentProvider => ({
  id,
  async start() {
    if (envKeys.some((k) => !process.env[k])) throw new ProviderNotConfigured(id);
    throw new ProviderNotConfigured(id); // replace with the operator's API call
  },
});

export function getProvider(id: ProviderId): PaymentProvider {
  if ((process.env.PAYMENTS_MODE ?? "mock") === "mock") {
    return id === "card" ? mockCard : mockCarrier(id);
  }
  if (id === "libyana") return live(id, ["LIBYANA_MERCHANT_ID", "LIBYANA_API_KEY", "LIBYANA_API_URL"]);
  if (id === "almadar") return live(id, ["ALMADAR_MERCHANT_ID", "ALMADAR_API_KEY", "ALMADAR_API_URL"]);
  return live(id, ["CARD_MERCHANT_ID", "CARD_TERMINAL_ID", "CARD_SECRET_KEY", "CARD_GATEWAY_URL"]);
}
