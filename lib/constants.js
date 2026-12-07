export const STATUSES = ["Pending", "Confirmed", "Processing", "Packaging", "Shipped", "Delivered", "Cancelled", "Returned"];
export const LOW_STOCK = 5; // stock eta ba tar kom hole "Low stock" dekhabe
export const PAYMENTS = ["Cash on Delivery", "Card (Stripe)", "PayPal"];
export const STATUS_BADGE = { Pending: "bg-amber-100 text-amber-900", Confirmed: "bg-blue-100 text-blue-900", Processing: "bg-indigo-100 text-indigo-900", Packaging: "bg-cyan-100 text-cyan-900", Shipped: "bg-purple-100 text-purple-900", Delivered: "bg-green-100 text-green-900", Cancelled: "bg-red-100 text-red-900", Returned: "bg-orange-100 text-orange-900" };
// Ei status e stock kome thake (Confirm hole kome). Pending/Cancelled/Returned e kome na.
export const STOCK_STATUSES = ["Confirmed", "Processing", "Packaging", "Shipped", "Delivered"];
// Ei status gulo sale hisabe dhora hoy na
export const INACTIVE = ["Cancelled", "Returned"];

// Customer ke je message dekhano hobe (My Orders)
export const STATUS_MESSAGE = {
  Pending: "Your order has been received. Waiting for confirmation.",
  Confirmed: "Your Order Has Been Confirmed",
  Processing: "Your Order Is Being Processed",
  Packaging: "Your Order Is Being Packaged",
  Shipped: "Your Order Has Been Shipped",
  Delivered: "Your Order Has Been Delivered",
  Cancelled: "Your Order Has Been Cancelled",
  Returned: "Your order has been returned",
};
// In-app notification er lekha
export const NOTIFY_MESSAGE = {
  Pending: "Your order is now pending review.",
  Confirmed: "Your order has been confirmed!",
  Processing: "Your order is now being processed.",
  Packaging: "Your order is being packaged.",
  Shipped: "Your order has been shipped!",
  Delivered: "Your order has been delivered.",
  Cancelled: "Your order has been cancelled.",
  Returned: "Your order has been marked as returned.",
};
// Timeline er dhap
export const TIMELINE = [["Pending", "Order Placed"], ["Confirmed", "Order Confirmed"], ["Processing", "Processing"], ["Packaging", "Packaging"], ["Shipped", "Shipped"], ["Delivered", "Delivered"]];
