"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
// Admin status bodlale customer er page nijei update hoy (prottek 10 second, ar tab e fire ashle)
export default function AutoRefresh({ seconds = 10 }) {
  const router = useRouter();
  useEffect(() => {
    const go = () => { if (!document.hidden) router.refresh(); };
    const t = setInterval(go, seconds * 1000);
    document.addEventListener("visibilitychange", go);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [router, seconds]);
  return <p className="text-xs text-ink/50 mb-3"><span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1.5 align-middle" aria-hidden="true" />Live: status updates automatically</p>;
}
