"use client";
import { useEffect } from "react";
import { useStore } from "./Store";

// Cart e jog korle upore/niche ekta confirmation message 3 second dekhabe
export default function Toast() {
  const { notice, clearNotice } = useStore();
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(clearNotice, 2800);
    return () => clearTimeout(t);
  }, [notice, clearNotice]);
  if (!notice) return null;
  return (
    <div key={notice.id} role="status" aria-live="polite" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] bg-ink text-white rounded-full px-5 py-3 text-sm shadow-lg flex items-center gap-2 max-w-[90vw]">
      <span className="text-green-400 font-bold">✓</span>
      <span className="truncate">{notice.text}</span>
    </div>
  );
}
