import { NextResponse } from "next/server";
import { one } from "@/lib/db";
import { handleCallback } from "@/lib/payments";
import type { ProviderId } from "@/lib/payments/providers";

const KNOWN = ["libyana", "almadar", "card"];

async function run(provider: string, params: URLSearchParams) {
  if (!KNOWN.includes(provider)) return null;
  try { return await handleCallback(provider as ProviderId, params); } catch { return null; }
}

/** Browser returning from the gateway's page. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const url = new URL(req.url);
  const r = await run((await params).provider, url.searchParams);
  const base = process.env.APP_URL ?? url.origin;
  if (r?.status === "paid") return NextResponse.redirect(new URL("/account?paid=1", base), 303);
  const p = r ? await one<{ plan_code: string }>("SELECT plan_code FROM payments WHERE id=$1", [r.paymentId]) : null;
  return NextResponse.redirect(new URL(`/checkout?plan=${p?.plan_code ?? "yearly"}&failed=1`, base), 303);
}

/** Server-to-server notification from the gateway. */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const ct = req.headers.get("content-type") ?? "";
  const body = ct.includes("json")
    ? new URLSearchParams(Object.entries((await req.json().catch(() => ({}))) as Record<string, string>))
    : new URLSearchParams(await req.text());
  const r = await run((await params).provider, body);
  return NextResponse.json({ ok: !!r }, { status: r ? 200 : 400 });
}
