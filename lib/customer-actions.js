"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { DISTRICTS } from "@/lib/districts";
import { customerCookie, getCustomer, norm, validMobile, hashPassword, checkPassword, tooMany, failed, cleared } from "@/lib/customer-auth";

const safeNext = (n) => (typeof n === "string" && /^\/(?!\/)/.test(n) ? n : "/account");
const setSession = (id) => cookies().set("cust", customerCookie(id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production" });
const back = (mode, error, next) => redirect(`/account?mode=${mode}&error=${encodeURIComponent(error)}${next && next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`);
const text = (f, k, max) => String(f.get(k) || "").trim().slice(0, max);
const LOCK = "Too many attempts. Please try again after 10 minutes.";

export async function registerCustomer(formData) {
  const name = text(formData, "name", 80), mobile = text(formData, "mobile", 11), district = text(formData, "district", 40);
  const thana = text(formData, "thana", 60), address = text(formData, "address", 250);
  const pw = String(formData.get("password") || ""), pw2 = String(formData.get("password2") || "");
  const next = safeNext(formData.get("next"));
  if (!name || !thana || !address) back("register", "Please enter your name, city and home address.", next);
  if (!validMobile(mobile)) back("register", "Enter a valid mobile number, e.g. 01712345678.", next);
  if (!DISTRICTS.includes(district)) back("register", "Please select a state.", next);
  if (pw.length < 8) back("register", "Password must be at least 8 characters.", next);
  if (pw !== pw2) back("register", "The two passwords do not match.", next);
  if (await db.customer.findUnique({ where: { mobile } })) back("login", "This number already has an account. Log in, or use Forgot password if you forgot it.", next);
  const c = await db.customer.create({ data: { name, mobile, district, thana, address, passwordHash: hashPassword(pw) } });
  setSession(c.id);
  redirect(next);
}

export async function loginCustomer(formData) {
  const mobile = text(formData, "mobile", 11), pw = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));
  if (await tooMany(mobile)) back("login", LOCK, next);
  const c = validMobile(mobile) ? await db.customer.findUnique({ where: { mobile } }) : null;
  if (!c) back("register", "No account found with this mobile number. Please create a new account.", next);
  if (!c.passwordHash) back("forgot", "This account has no password yet. Set a new password below.", next);
  if (!checkPassword(pw, c.passwordHash)) {
    await failed(mobile);
    await new Promise((r) => setTimeout(r, 800));
    back("login", "Wrong password. Please try again.", next);
  }
  await cleared(mobile);
  setSession(c.id);
  redirect(next);
}

// Password bhule gele: number + registration er somoy deya naam, district, thana milale notun password set kora jay
export async function resetPassword(formData) {
  const mobile = text(formData, "mobile", 11), name = text(formData, "name", 80), district = text(formData, "district", 40), thana = text(formData, "thana", 60);
  const pw = String(formData.get("password") || ""), pw2 = String(formData.get("password2") || "");
  const next = safeNext(formData.get("next"));
  const key = "reset:" + mobile;
  if (await tooMany(key)) back("forgot", LOCK, next);
  if (pw.length < 8) back("forgot", "New password must be at least 8 characters.", next);
  if (pw !== pw2) back("forgot", "The two passwords do not match.", next);
  const c = validMobile(mobile) ? await db.customer.findUnique({ where: { mobile } }) : null;
  // Ager (v7) account e district/thana nei, tai shudhu naam milaleo hobe, ar notun district/thana save hobe
  const legacy = c && !c.district;
  const ok = c && norm(c.name) === norm(name) && (legacy || (c.district === district && norm(c.thana) === norm(thana)));
  if (!ok) {
    await failed(key);
    await new Promise((r) => setTimeout(r, 800));
    back("forgot", "The details do not match. Enter the exact name, state and city you registered with.", next);
  }
  await cleared(key);
  const data = { passwordHash: hashPassword(pw) };
  if (legacy && DISTRICTS.includes(district) && thana) { data.district = district; data.thana = thana; }
  await db.customer.update({ where: { id: c.id }, data });
  setSession(c.id);
  redirect(next);
}

export async function logoutCustomer() {
  cookies().delete("cust");
  redirect("/");
}

export async function markAllRead() {
  const c = await getCustomer();
  if (!c) return;
  await db.notification.updateMany({ where: { read: false, order: { customerId: c.id } }, data: { read: true } });
  revalidatePath("/account", "layout");
}

// COD order er por customer bKash/Nagad diye pay korle Transaction ID save
export async function submitOnlinePayment(formData) {
  const c = await getCustomer();
  if (!c) redirect("/account");
  const id = Number(formData.get("orderId"));
  const method = formData.get("method") === "Nagad" ? "Nagad" : "bKash";
  const ref = String(formData.get("ref") || "").trim().slice(0, 60);
  const o = await db.order.findFirst({ where: { id, customerId: c.id } });
  if (!o || ["Cancelled", "Returned"].includes(o.status)) redirect("/account");
  if (ref.length < 4) redirect(`/account/orders/${id}`);
  await db.order.update({ where: { id }, data: { payment: method, paymentRef: ref } });
  revalidatePath(`/account/orders/${id}`); revalidatePath("/account", "layout");
  redirect(`/account/orders/${id}`);
}
