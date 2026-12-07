// Invoice PDF toiri (pdfkit). Bangla ar English dutoi support kore.
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

const F = (n) => path.join(process.cwd(), "lib", "fonts", n);
const FONTS = { "L-R": "hind-siliguri-latin-400-normal.woff", "L-B": "hind-siliguri-latin-600-normal.woff", "B-R": "hind-siliguri-bengali-400-normal.woff", "B-B": "hind-siliguri-bengali-600-normal.woff" };
const isBn = (ch) => /[\u0980-\u09FF\u200c\u200d]/.test(ch);
const tk = (n) => "$" + Number(n).toLocaleString("en-US");

// text ke Bangla / English tukra kore alada font e lekha
function runs(text) {
  const out = [];
  for (const ch of String(text ?? "")) {
    const bn = isBn(ch); // Bangla akkhor = Bangla font, baki shob (space, comma, English) = Latin font
    const last = out[out.length - 1];
    if (last && last.bn === bn) last.t += ch;
    else out.push({ bn, t: ch });
  }
  return out;
}
function put(doc, text, x, y, { bold = false, size = 10, color = "#2B1B2E", ...opts } = {}) {
  const rs = runs(text);
  if (!rs.length) rs.push({ bn: false, t: " " });
  doc.fontSize(size).fillColor(color);
  rs.forEach((r, i) => {
    doc.font(`${r.bn ? "B" : "L"}-${bold ? "B" : "R"}`);
    const o = { ...opts, continued: i < rs.length - 1 };
    if (i === 0) doc.text(r.t, x, y, o); else doc.text(r.t, o);
  });
  return doc.y;
}

export function buildInvoicePdf({ shop, order, invoiceNo, dateText }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40, info: { Title: `Invoice ${invoiceNo}`, Author: shop.name } });
    for (const [k, f] of Object.entries(FONTS)) doc.registerFont(k, fs.readFileSync(F(f)));
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const L = 40, R = 555, W = R - L;
    put(doc, shop.name, L, 40, { bold: true, size: 20, color: "#5B2A4E", width: 300 });
    put(doc, shop.address, L, 66, { size: 9, width: 300 });
    put(doc, `${shop.phone} | ${shop.email}`, L, doc.y + 1, { size: 9, width: 300 });
    put(doc, "INVOICE", 340, 40, { bold: true, size: 20, align: "right", width: R - 340 });
    put(doc, invoiceNo, 340, 66, { bold: true, size: 10, align: "right", width: R - 340 });
    put(doc, `Order: ${order.orderNo}`, 340, 80, { size: 9, align: "right", width: R - 340 });
    put(doc, `Date: ${dateText}`, 340, 92, { size: 9, align: "right", width: R - 340 });
    put(doc, `Status: ${order.status}`, 340, 104, { size: 9, align: "right", width: R - 340 });

    let y = 130;
    doc.moveTo(L, y).lineTo(R, y).strokeColor("#E6D8DD").stroke();
    y += 12;
    put(doc, "BILL TO", L, y, { bold: true, size: 9, color: "#5B2A4E" });
    put(doc, "PAYMENT", 340, y, { bold: true, size: 9, color: "#5B2A4E" });
    put(doc, order.name, L, y + 14, { bold: true, size: 11, width: 280 });
    let ly = put(doc, `Mobile: ${order.mobile}`, L, doc.y + 2, { size: 10, width: 280 });
    ly = put(doc, order.address, L, ly + 2, { size: 10, width: 280 });
    put(doc, order.payment, 340, y + 14, { size: 10, width: R - 340 });

    y = Math.max(ly, y + 40) + 16;
    const col = { item: L + 6, opt: L + 215, price: L + 325, qty: L + 395, amt: L + 430 };
    doc.rect(L, y, W, 22).fill("#F7EEF1");
    put(doc, "Item", col.item, y + 6, { bold: true, size: 9 });
    put(doc, "Size / Color", col.opt, y + 6, { bold: true, size: 9 });
    put(doc, "Price", col.price, y + 6, { bold: true, size: 9 });
    put(doc, "Qty", col.qty, y + 6, { bold: true, size: 9 });
    put(doc, "Amount", col.amt, y + 6, { bold: true, size: 9, align: "right", width: R - 6 - col.amt });
    y += 28;

    for (const i of order.items) {
      if (y > 740) { doc.addPage(); y = 40; }
      const e1 = put(doc, i.name, col.item, y, { size: 10, width: 200 });
      put(doc, [i.size, i.color].filter(Boolean).join(" / "), col.opt, y, { size: 10, width: 105 });
      put(doc, tk(i.price), col.price, y, { size: 10, width: 65 });
      put(doc, String(i.qty), col.qty, y, { size: 10, width: 30 });
      put(doc, tk(i.price * i.qty), col.amt, y, { size: 10, align: "right", width: R - 6 - col.amt });
      y = Math.max(e1, y + 14) + 6;
      doc.moveTo(L, y - 3).lineTo(R, y - 3).strokeColor("#E6D8DD").stroke();
    }

    if (y > 700) { doc.addPage(); y = 40; }
    y += 8;
    const row = (label, val, bold = false, size = 10) => {
      put(doc, label, 330, y, { bold, size, width: 120 });
      put(doc, val, 450, y, { bold, size, align: "right", width: R - 6 - 450 + 6 });
      y += size + 6;
    };
    const sub = order.items.reduce((s, i) => s + i.price * i.qty, 0);
    row("Subtotal", tk(sub));
    if (order.discount > 0) row("Discount", "- " + tk(order.discount));
    row("Delivery", order.deliveryFee > 0 ? tk(order.deliveryFee) : "Free");
    doc.moveTo(330, y).lineTo(R, y).strokeColor("#5B2A4E").stroke(); y += 6;
    row("Total", tk(order.total), true, 13);

    put(doc, `Thank you for shopping with ${shop.name}.`, L, Math.max(y + 40, 760), { size: 10, align: "center", width: W, color: "#5B2A4E" });
    doc.end();
  });
}
