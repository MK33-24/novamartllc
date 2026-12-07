import { StoreProvider } from "@/components/Store";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Overlays from "@/components/Overlays";
import Toast from "@/components/Toast";
import PushOptIn from "@/components/PushOptIn";
import { db } from "@/lib/db";
import { getCustomer, fullAddress } from "@/lib/customer-auth";
import { getSettings } from "@/lib/settings";
import { SHOP_NAME, FOOTER_TITLE } from "@/lib/config";

export async function generateMetadata() {
  const s = await getSettings();
  return {
    title: SHOP_NAME,
    description: FOOTER_TITLE,
    icons: s.favicon ? { icon: s.favicon, shortcut: s.favicon, apple: s.favicon } : undefined,
  };
}

export default async function ShopLayout({ children }) {
  const [c, s] = await Promise.all([getCustomer(), getSettings()]);
  const unread = c ? await db.notification.count({ where: { read: false, order: { customerId: c.id } } }) : 0;
  const customer = c ? { id: c.id, name: c.name, mobile: c.mobile, address: fullAddress(c), district: c.district } : null;
  return (
    <StoreProvider customer={customer} shop={{ bkashNumber: s.bkashNumber, nagadNumber: s.nagadNumber, sendMoneyNote: s.sendMoneyNote }}>
      <Header unread={unread} logo={s.logo || ""} />
      <main>{children}</main>
      <Footer />
      <Overlays />
      <Toast />
      <PushOptIn />
    </StoreProvider>
  );
}
