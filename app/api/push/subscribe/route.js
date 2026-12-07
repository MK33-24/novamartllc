import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Browser er push subscription save. Mobile number diye link hoy (login lagbe na).
export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const mobile = String(b.mobile || "").trim();
  if (!/^01[3-9]\d{8}$/.test(mobile)) return NextResponse.json({ error: "Enter a valid mobile number." }, { status: 400 });
  const s = b.subscription || {};
  if (!s.endpoint || s.endpoint.length > 1000 || !s.keys || !s.keys.p256dh || !s.keys.auth) {
    return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
  }
  await db.pushSubscription.upsert({
    where: { endpoint: s.endpoint },
    update: { mobile, p256dh: s.keys.p256dh, auth: s.keys.auth },
    create: { endpoint: s.endpoint, mobile, p256dh: s.keys.p256dh, auth: s.keys.auth },
  });
  return NextResponse.json({ ok: true });
}
