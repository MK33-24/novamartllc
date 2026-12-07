import * as webpush from "web-push";
import { db } from "@/lib/db";
import { NOTIFY_MESSAGE } from "@/lib/constants";

// VAPID keys .env / Vercel e thakte hobe. Na thakle push silently skip hobe (site thik thakbe).
let ready = false;
function init() {
  if (ready) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:novamart4858@gmail.com", pub, priv);
  ready = true;
  return true;
}

// Ei mobile number er sob subscribed device e push
export async function pushToMobile(mobile, title, body, url = "/account") {
  if (!init()) return;
  const subs = await db.pushSubscription.findMany({ where: { mobile } });
  const payload = JSON.stringify({ title, body, url });
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
    } catch (e) {
      // 404/410 = device subscription ar kaj korche na, delete
      if (e.statusCode === 404 || e.statusCode === 410) await db.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
    }
  }));
}

export async function pushOrderStatus(orderId, status) {
  const o = await db.order.findUnique({ where: { id: orderId }, select: { mobile: true, orderNo: true } });
  if (!o) return;
  await pushToMobile(o.mobile, "Nova Mart", `${NOTIFY_MESSAGE[status] || "Your order was updated."} (Order ${o.orderNo})`);
}
