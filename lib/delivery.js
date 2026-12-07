// Delivery charge. Nova Mart: flat rate shipping (USD).
export const DELIVERY_FLAT = 10;

// Cart er sob product free delivery hole 0, na hole flat charge.
export function deliveryFee(items) {
  if (!items.length) return 0;
  if (items.every((i) => i.free)) return 0;
  return DELIVERY_FLAT;
}
