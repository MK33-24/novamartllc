"use client";
import { useState } from "react";
import { loginCustomer, registerCustomer, resetPassword } from "@/lib/customer-actions";
import { DISTRICTS } from "@/lib/districts";
import { SHOP_NAME } from "@/lib/config";

const field = "w-full rounded-full border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-[#C2185B] focus:ring-2 focus:ring-[#F9D3E2]";
const area = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-[#C2185B] focus:ring-2 focus:ring-[#F9D3E2]";
const label = "block text-sm font-medium text-ink/80 mb-1.5";
const primary = "w-full rounded-full py-3.5 text-white font-semibold shadow-md bg-gradient-to-r from-[#C2185B] to-[#F06292] hover:opacity-95 transition";
const link = "font-semibold text-[#C2185B] hover:underline";

const EyeIcon = ({ open }) => open
  ? <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
  : <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2A9.7 9.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 6 10 6a9.6 9.6 0 0 0 4.4-1.1" /></svg>;

// Password field, eye icon diye dekha / lukano
function PassInput({ name, label: text, minLength, autoComplete, placeholder }) {
  const [show, setShow] = useState(true);
  return (
    <div>
      <label className={label}>{text}</label>
      <div className="relative">
        <input name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} placeholder={placeholder} autoCapitalize="none" spellCheck={false} className={`${field} pr-12`} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/50 hover:text-[#C2185B]">
          <EyeIcon open={show} />
        </button>
      </div>
    </div>
  );
}

const MobileField = () => (
  <div>
    <label className={label}>Mobile number</label>
    <input name="mobile" required inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" autoComplete="tel" className={field} />
  </div>
);
const NameField = () => (
  <div>
    <label className={label}>Full name</label>
    <input name="name" required maxLength={80} autoComplete="name" placeholder="Your full name" className={field} />
  </div>
);
const AreaFields = () => (
  <div className="grid grid-cols-2 gap-3">
    <div>
      <label className={label}>State</label>
      <select name="district" required defaultValue="" className={field}>
        <option value="" disabled>Select</option>
        {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
      </select>
    </div>
    <div>
      <label className={label}>City</label>
      <input name="thana" required maxLength={60} placeholder="e.g. Albuquerque" className={field} />
    </div>
  </div>
);

export default function AuthPanel({ mode = "login", error = "", next = "/account" }) {
  const [tab, setTab] = useState(["register", "forgot"].includes(mode) ? mode : "login");
  const action = tab === "register" ? registerCustomer : tab === "forgot" ? resetPassword : loginCustomer;
  const heads = {
    login: ["Customer login", `Sign in to ${SHOP_NAME}`],
    register: ["Customer register", "Create your account"],
    forgot: ["Password reset", "Forgotten password?"],
  };
  const [kicker, title] = heads[tab];

  return (
    <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-gradient-to-br from-[#FCE4EE] via-white to-[#FFF1F6] px-4 py-10">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#F8BBD0]/40 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#F48FB1]/30 blur-3xl" aria-hidden="true" />

      <div className="relative w-full max-w-md rounded-3xl border border-white bg-white/95 p-6 sm:p-8 shadow-2xl">
        <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C2185B]">{kicker}</p>
        <h1 className="mt-2 text-2xl sm:text-[28px] font-bold text-ink">{title}</h1>

        <form key={tab} action={action} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />

          {tab === "login" && (
            <>
              <MobileField />
              <PassInput name="password" label="Password" autoComplete="current-password" placeholder="Enter your password" />
              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              <button className={primary}>Sign in</button>
              <div className="space-y-2 pt-2 text-center text-sm text-ink/70">
                <p>New customer? <button type="button" onClick={() => setTab("register")} className={link}>Create an account</button></p>
                <p><button type="button" onClick={() => setTab("forgot")} className={link}>Forgotten password?</button></p>
              </div>
            </>
          )}

          {tab === "register" && (
            <>
              <NameField />
              <MobileField />
              <AreaFields />
              <div>
                <label className={label}>Home address</label>
                <textarea name="address" required rows={2} maxLength={250} autoComplete="street-address" placeholder="House no, road no, area" className={area} />
              </div>
              <PassInput name="password" label="Password (at least 8 characters)" minLength={8} autoComplete="new-password" placeholder="At least 8 characters" />
              <PassInput name="password2" label="Re-enter password" minLength={8} autoComplete="new-password" placeholder="Re-enter password" />
              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              <button className={primary}>Create account</button>
              <p className="pt-2 text-center text-sm text-ink/70">Already have an account? <button type="button" onClick={() => setTab("login")} className={link}>Sign in</button></p>
            </>
          )}

          {tab === "forgot" && (
            <>
              <p className="text-sm text-ink/70">Use the name, mobile, state and city you registered with to set a new password.</p>
              <NameField />
              <MobileField />
              <AreaFields />
              <PassInput name="password" label="New password (at least 8 characters)" minLength={8} autoComplete="new-password" placeholder="New password" />
              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              <button className={primary}>Set new password</button>
              <p className="pt-2 text-center text-sm text-ink/70"><button type="button" onClick={() => setTab("login")} className={link}>Back to sign in</button></p>
            </>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-ink/50">By continuing, you agree to {SHOP_NAME}&apos;s <span className="font-semibold text-[#C2185B]">Terms</span> and <span className="font-semibold text-[#C2185B]">Privacy Policy</span>.</p>
      </div>
    </section>
  );
}
