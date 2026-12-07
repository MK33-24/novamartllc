"use client";
import { useState } from "react";

// Online payment (Stripe / PayPal) baki thakle "Pay now" button. Click korle secure payment page e pathay.
export default function PayOnline({ orderNo, payment }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pay = async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/payments/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNo }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Payment could not start.");
      window.location.href = d.url;
    } catch (e) {
      setErr(e.message || "Payment could not start.");
      setBusy(false);
    }
  };
  return (
    <div className="mt-4">
      <button onClick={pay} disabled={busy} className="bg-plum text-white rounded-md px-5 py-3 font-medium disabled:opacity-60">
        {busy ? "Opening secure payment..." : `Pay now (${payment === "PayPal" ? "PayPal" : "Card"})`}
      </button>
      {err && <p className="text-sm text-red-700 mt-2">{err}</p>}
    </div>
  );
}
