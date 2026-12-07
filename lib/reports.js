import { db, storeDay } from "@/lib/db";

export const RANGES = [["today", "Today", 1], ["7", "Last 7 days", 7], ["30", "Last 30 days", 30], ["month", "This month", 0], ["all", "All time", -1]];

export function rangeStart(key) {
  const now = new Date();
  if (key === "all") return "";
  if (key === "month") return storeDay(now).slice(0, 8) + "01";
  const days = key === "today" ? 1 : key === "30" ? 30 : 7;
  return storeDay(new Date(now.getTime() - (days - 1) * 86400000));
}

export async function ordersInRange(key) {
  const start = rangeStart(key);
  const orders = await db.order.findMany({ orderBy: { createdAt: "asc" }, include: { items: true } });
  return orders.filter((o) => !start || storeDay(o.createdAt) >= start);
}
