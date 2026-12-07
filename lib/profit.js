import { INACTIVE } from "@/lib/constants";

export const isActive = (status) => !INACTIVE.includes(status);
export const invoiceNo = (o) => "INV-" + String(o.orderNo).replace(/^ORD/, "");

// Ek ta order er profit hisab. order e items thakte hobe.
// Cancelled/Returned: bikri o product cost dhora hoy na, kintu courier/packaging/onno kharcha loss hisabe thake.
export function calc(o) {
  const items = o.items || [];
  const gross = items.reduce((s, i) => s + i.price * i.qty, 0);
  const cost = items.reduce((s, i) => s + (i.cost || 0) * i.qty, 0);
  const expenses = (o.courierCost || 0) + (o.packagingCost || 0) + (o.otherExpense || 0);
  const active = isActive(o.status);
  return {
    active, gross, discount: o.discount || 0, net: active ? o.total : 0,
    cost: active ? cost : 0, courier: o.courierCost || 0, packaging: o.packagingCost || 0, other: o.otherExpense || 0,
    expenses, profit: active ? o.total - cost - expenses : -expenses,
  };
}
