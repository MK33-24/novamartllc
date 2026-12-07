const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();
// Nova Mart sample products. Price USD. Colors must match lib/products.js COLORS list.
// [name, category, price, oldPrice, colors, sizes(storage), rating, reviews, hue, description]
const P = [
  ["Wireless Noise-Cancelling Headphones", "Audio", 129, 179, "Black,White,Navy", "", 4.7, 58, 210, "Over-ear Bluetooth headphones with active noise cancelling and 30-hour battery."],
  ["Bluetooth Portable Speaker", "Audio", 59, null, "Black,Royal Blue,Red", "", 4.5, 34, 200, "Waterproof speaker with deep bass and 12-hour playtime."],
  ["Wireless Earbuds Pro", "Audio", 79, null, "White,Black", "", 4.6, 205, 190, "Compact earbuds with charging case, touch controls and clear calls."],
  ["5G Smartphone 6.5\"", "Phones", 499, 549, "Black,Silver Ash,Royal Blue", "128GB,256GB", 4.6, 112, 260, "6.5-inch AMOLED display, triple camera and all-day battery."],
  ["Ultra Slim Laptop 14\"", "Laptops", 899, 1049, "Silver Ash,Charcoal", "256GB,512GB", 4.7, 40, 230, "Lightweight laptop with fast SSD storage and long battery life."],
  ["Smartwatch Fitness Tracker", "Wearables", 89, 119, "Black,Rose Gold,Silver Ash", "", 4.4, 77, 280, "Heart-rate and sleep tracking, GPS and water resistance."],
  ["20000mAh Power Bank USB-C", "Accessories", 35, 45, "Black,White", "", 4.5, 90, 150, "High-capacity power bank with fast USB-C charging."],
  ["Fast Charging USB-C Cable 2m", "Accessories", 15, null, "Black,White", "", 4.3, 310, 120, "Braided 2-metre cable for fast charging and data sync."],
  ["4K Action Camera", "Cameras", 189, 229, "Black", "", 4.4, 26, 40, "Waterproof 4K camera with stabilisation and wide-angle lens."],
  ["Gaming Mouse RGB", "Gaming", 45, 60, "Black", "", 4.6, 140, 0, "Lightweight gaming mouse with adjustable DPI and RGB lighting."],
];
const STOCK = [24, 12, 40, 18, 6, 30, 45, 80, 5, 0];
const CATS = ["Phones", "Laptops", "Audio", "Wearables", "Cameras", "Gaming", "Accessories"];
(async () => {
  if (!(await db.product.count())) {
    for (const [i, [name, category, price, oldPrice, colors, sizes, rating, reviews, hue, description]] of P.entries())
      await db.product.create({ data: { name, category, price, oldPrice, colors, sizes, rating, reviews, hue, description, stock: STOCK[i], costPrice: Math.round((price * 0.6) / 1) } });
    console.log("Database ready with", P.length, "sample products.");
  }
  // Cancelled/Returned order e stock deducted thake na
  await db.order.updateMany({ where: { status: { in: ["Cancelled", "Returned"] } }, data: { stockDeducted: false } });
  // Ager order gulor timeline e ekta entry boshai (jodi na thake)
  for (const o of await db.order.findMany({ where: { logs: { none: {} } } })) {
    await db.orderStatusLog.create({ data: { orderId: o.id, status: "Pending", createdAt: o.createdAt } });
    if (o.status !== "Pending") await db.orderStatusLog.create({ data: { orderId: o.id, status: o.status, createdAt: o.createdAt } });
  }
  if (!(await db.category.count())) {
    for (const [i, name] of CATS.entries()) await db.category.create({ data: { name, sortOrder: i + 1, usesColor: true } });
    console.log("Categories ready:", CATS.join(", "));
  }
})().finally(() => db.$disconnect());
