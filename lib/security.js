import crypto from "crypto";
import { incrWindow } from "@/lib/ratelimit";

// Secret na thakle ba choto hole app error dibe (fallback "change-me" nei)
export function getAdminSecret() {
  const s = process.env.ADMIN_SECRET || "";
  if (s.length < 32) throw new Error("ADMIN_SECRET missing or too short (min 32 characters). Set it in .env / Vercel Environment Variables.");
  return s;
}
export function getCustomerSecret() {
  const s = process.env.CUSTOMER_SECRET || process.env.ADMIN_SECRET || "";
  if (s.length < 32) throw new Error("CUSTOMER_SECRET (or ADMIN_SECRET) missing or too short (min 32 characters).");
  return s;
}

// Timing-safe string compare
export function safeEqual(a, b) {
  const h = (x) => crypto.createHash("sha256").update(String(x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
}

// true = allowed, false = limit cross kora hoyeche
export async function rateLimit(key, max, windowMs) {
  const n = await incrWindow("rl:" + key, windowMs);
  return n <= max;
}
