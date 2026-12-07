import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSecret } from "@/lib/security";

export const adminToken = () => crypto.createHmac("sha256", getAdminSecret()).update("admin").digest("hex");

export function isAdmin() {
  const v = Buffer.from(cookies().get("admin")?.value || "");
  const t = Buffer.from(adminToken());
  return v.length === t.length && crypto.timingSafeEqual(v, t);
}

export function requireAdmin() {
  if (!isAdmin()) redirect("/admin/login");
}
