import "./globals.css";
import { Marcellus, Hind_Siliguri } from "next/font/google";
import { SHOP_NAME } from "@/lib/config";

const head = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-head" });
const body = Hind_Siliguri({ weight: ["400", "500", "600"], subsets: ["latin", "bengali"], variable: "--font-body" });

export const viewport = { width: "device-width", initialScale: 1 };
export const metadata = { title: `${SHOP_NAME} | Electronics & Gadgets`, description: "Nova Mart - Smart Choice. Phones, laptops, audio, wearables and gadgets." };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
