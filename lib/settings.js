import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { PHONE, EMAIL, WHATSAPP_LINK, FACEBOOK, TIKTOK_LINK, FACTORY_ADDRESS, OFFICE_ADDRESS, DELIVERY_NOTE, FOOTER_TITLE } from "@/lib/config";

// Default value. Admin > Settings theke edit korle DB er value-i dekhabe.
const DEFAULTS = {
  logo: "/brand/logo.png",
  favicon: "/brand/favicon.png",
  footerTitle: FOOTER_TITLE,
  phone: PHONE,
  email: EMAIL,
  whatsappLink: WHATSAPP_LINK,
  facebookLink: FACEBOOK,
  tiktokLink: TIKTOK_LINK,
  factoryAddress: FACTORY_ADDRESS,
  officeAddress: OFFICE_ADDRESS,
  deliveryNote: DELIVERY_NOTE,
  bkashNumber: "",
  nagadNumber: "",
  sendMoneyNote: "",
  socials: "",
};

// Logo, favicon, footer, contact, payment ityadi settings
export const getSettings = unstable_cache(async function getSettings() {
  const rows = await db.siteSetting.findMany();
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}, ["site-settings"], { tags: ["settings"] });
