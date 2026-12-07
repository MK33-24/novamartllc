import Link from "next/link";
import { getCategories } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { SHOP_NAME } from "@/lib/config";
import { WhatsAppIcon, FacebookIcon, TikTokIcon } from "@/components/SocialIcons";

const h = "font-semibold text-white mb-3 uppercase tracking-wide text-xs";
const link = "inline-flex items-center gap-2 hover:text-white";

export default async function Footer() {
  const [cats, s] = await Promise.all([getCategories(), getSettings()]);
  // Extra social: "Name | https://link" format, prottek line e ekta
  const extra = (s.socials || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0] && x[1]);
  return (
    <footer className="mt-16 bg-ink text-white/85">
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          {s.logo
            ? <img src={s.logo} alt={SHOP_NAME} className="h-14 w-auto rounded bg-white object-contain p-1" />
            : <p className="font-head text-2xl text-white">{SHOP_NAME}</p>}
          <p className="leading-relaxed text-white/70">{s.footerTitle}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            {s.whatsappLink && <a href={s.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="hover:opacity-80"><WhatsAppIcon /></a>}
            {s.facebookLink && <a href={s.facebookLink} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:opacity-80"><FacebookIcon /></a>}
            {s.tiktokLink && <a href={s.tiktokLink} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="hover:opacity-80"><TikTokIcon /></a>}
            {extra.map(([label, url]) => (
              <a key={label + url} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white hover:bg-white/25">{label.charAt(0).toUpperCase()}</a>
            ))}
          </div>
        </div>

        <div>
          <h4 className={h}>Shop</h4>
          <ul className="space-y-2">
            {cats.map((c) => <li key={c.id}><Link href="/#shop" className="hover:text-white">{c.name}</Link></li>)}
          </ul>
        </div>

        <div>
          <h4 className={h}>Contact</h4>
          <ul className="space-y-2">
            {s.phone && <li><a href={`tel:${s.phone}`} className="hover:text-white">{s.phone}</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`} className="break-all hover:text-white">{s.email}</a></li>}
            {s.whatsappLink && <li><a href={s.whatsappLink} target="_blank" rel="noopener noreferrer" className={link}><WhatsAppIcon className="w-6 h-6" />WhatsApp chat</a></li>}
            {s.facebookLink && <li><a href={s.facebookLink} target="_blank" rel="noopener noreferrer" className={link}><FacebookIcon className="w-6 h-6" />Facebook page</a></li>}
            {s.tiktokLink && <li><a href={s.tiktokLink} target="_blank" rel="noopener noreferrer" className={link}><TikTokIcon className="w-6 h-6" />TikTok</a></li>}
            {extra.map(([label, url]) => <li key={"l" + label + url}><a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-white">{label}</a></li>)}
          </ul>
        </div>

        <div className="space-y-6">
          {s.factoryAddress && <div><h4 className={h}>Factory</h4><p>{s.factoryAddress}</p></div>}
          {s.officeAddress && <div><h4 className={h}>Office</h4><p>{s.officeAddress}</p></div>}
          {s.deliveryNote && <div><h4 className={h}>Delivery</h4><p>{s.deliveryNote}</p></div>}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} {SHOP_NAME}. All rights reserved.
      </div>
    </footer>
  );
}
