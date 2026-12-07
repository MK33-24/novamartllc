import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { saveLogo, saveFavicon, removeSetting, saveSiteText } from "@/lib/actions";
import ConfirmButton from "@/components/admin/ConfirmButton";

export const dynamic = "force-dynamic";
const box = "bg-white border border-line rounded-xl p-5";
const inp = "w-full border border-line rounded-md px-3 py-2 bg-white text-sm";

export default async function Settings({ searchParams }) {
  requireAdmin();
  const s = await getSettings();
  const field = (name, label, type = "text") => (
    <label className="block text-sm">{label}<input name={name} type={type} defaultValue={s[name]} className={inp} /></label>
  );
  return (
    <>
      <h2 className="font-head text-2xl text-plum mb-3">Site settings</h2>
      {searchParams.saved && <p className="mb-3 text-green-800 text-sm">Saved. Refresh the shop page to see the change.</p>}
      {searchParams.error && <p className="mb-3 text-red-700 text-sm">{searchParams.error}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <section className={box}>
          <h3 className="font-semibold mb-1">Logo</h3>
          <p className="text-sm text-ink/60 mb-3">Shown in the header and footer. PNG or WEBP, max 2 MB.</p>
          {s.logo && <img src={s.logo} alt="" className="h-16 mb-3 object-contain bg-blush p-2 rounded" />}
          <form action={saveLogo} encType="multipart/form-data" className="flex flex-wrap items-center gap-2">
            <input type="file" name="file" accept="image/png,image/jpeg,image/webp" required className="text-sm" />
            <button className="bg-plum text-white rounded-md px-4 py-2 text-sm">Upload logo</button>
          </form>
          <form action={removeSetting} className="mt-3">
            <input type="hidden" name="key" value="logo" />
            <ConfirmButton msg="Remove the logo?" className="underline text-red-700 text-sm">Remove logo</ConfirmButton>
          </form>
        </section>

        <section className={box}>
          <h3 className="font-semibold mb-1">Favicon (browser tab icon)</h3>
          <p className="text-sm text-ink/60 mb-3">Square image, 512 x 512 px recommended. PNG, ICO, SVG, JPG or WEBP, max 1 MB.</p>
          {s.favicon && <img src={s.favicon} alt="" className="h-12 w-12 mb-3 object-contain bg-blush p-1 rounded" />}
          <form action={saveFavicon} encType="multipart/form-data" className="flex flex-wrap items-center gap-2">
            <input type="file" name="file" accept="image/png,image/x-icon,image/svg+xml,image/jpeg,image/webp" required className="text-sm" />
            <button className="bg-plum text-white rounded-md px-4 py-2 text-sm">Upload favicon</button>
          </form>
          <form action={removeSetting} className="mt-3">
            <input type="hidden" name="key" value="favicon" />
            <ConfirmButton msg="Remove the favicon?" className="underline text-red-700 text-sm">Remove favicon</ConfirmButton>
          </form>
        </section>
      </div>

      <section className={`${box} mt-5`}>
        <h3 className="font-semibold mb-1">Footer, contact, social links & payment</h3>
        <p className="text-sm text-ink/60 mb-4">Ekhane change korle footer, checkout e payment number ebong social link shob update hobe.</p>
        <form action={saveSiteText} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm">Footer title<textarea name="footerTitle" rows={2} defaultValue={s.footerTitle} className={inp} /></label>
          </div>
          {field("phone", "Phone")}
          {field("email", "Email", "email")}
          {field("whatsappLink", "WhatsApp link (wa.me/...)")}
          {field("facebookLink", "Facebook link")}
          {field("tiktokLink", "TikTok link")}
          {field("factoryAddress", "Factory address")}
          {field("officeAddress", "Office address")}
          {field("deliveryNote", "Delivery note")}
          <div className="sm:col-span-2 border-t border-line pt-3 mt-1 font-medium text-sm">Payment (checkout e dekhabe)</div>
          {field("bkashNumber", "bKash personal number")}
          {field("nagadNumber", "Nagad personal number")}
          <div className="sm:col-span-2">
            <label className="block text-sm">Send money note (charge er lekha)<textarea name="sendMoneyNote" rows={2} defaultValue={s.sendMoneyNote} className={inp} /></label>
          </div>
          <div className="sm:col-span-2 border-t border-line pt-3 mt-1 font-medium text-sm">Extra social links</div>
          <div className="sm:col-span-2">
            <label className="block text-sm">One link per line, format: Name | https://link
              <textarea name="socials" rows={4} defaultValue={s.socials} placeholder={"YouTube | https://youtube.com/@yourpage\nInstagram | https://instagram.com/yourpage"} className={inp} />
            </label>
          </div>
          <button className="sm:col-span-2 bg-plum text-white rounded-md py-3 font-medium">Save settings</button>
        </form>
      </section>
    </>
  );
}
