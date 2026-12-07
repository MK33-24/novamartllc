"use client";
import { useEffect, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function toUint8(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export default function PushOptIn() {
  const [supported, setSupported] = useState(false);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    setSupported(true);
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") setDone(true);
    }).catch(() => {});
  }, []);

  if (!supported || done) return null;

  const enable = async () => {
    if (!/^01[3-9]\d{8}$/.test(mobile)) return setMsg("Shothik mobile number din.");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setMsg("Notification allow kora hoyni.");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toUint8(KEY) });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, subscription: sub.toJSON() }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not save.");
      setDone(true);
      setOpen(false);
    } catch (e) {
      setMsg(e.message || "Could not enable notifications.");
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {!open ? (
        <button onClick={() => setOpen(true)} className="rounded-full bg-ink px-4 py-2 text-sm text-white shadow-lg">🔔 Order alerts</button>
      ) : (
        <div className="w-72 space-y-2 rounded-2xl bg-white p-4 text-sm shadow-2xl">
          <p className="font-semibold">Order update mobile e pan</p>
          <p className="text-xs text-ink/70">Apnar mobile number din. Login na korleo order er status notification pabben.</p>
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="numeric" placeholder="01XXXXXXXXX" className="w-full rounded-md border px-3 py-2" />
          {msg && <p className="text-xs text-red-700">{msg}</p>}
          <div className="flex gap-2">
            <button onClick={enable} className="flex-1 rounded-full bg-plum py-2 text-white">Allow</button>
            <button onClick={() => setOpen(false)} className="flex-1 rounded-full border py-2">Later</button>
          </div>
        </div>
      )}
    </div>
  );
}
