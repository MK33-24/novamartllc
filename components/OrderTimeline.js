import { TIMELINE } from "@/lib/constants";
import { fmtDate } from "@/lib/db";

// Order er visual tracking timeline. Server component, tai admin status bodlale refresh e update hoy.
export default function OrderTimeline({ order, logs }) {
  const when = {};
  for (const l of logs) when[l.status] = l.createdAt; // shesh entry thake
  when.Pending = logs.find((l) => l.status === "Pending")?.createdAt || order.createdAt;
  const st = order.status;
  const side = st === "Cancelled" || st === "Returned";
  const reachedIdx = TIMELINE.reduce((m, [k], i) => (when[k] ? i : m), 0);
  const cur = side ? reachedIdx : Math.max(0, TIMELINE.findIndex(([k]) => k === st));
  const steps = TIMELINE.map(([k, label], i) => ({ k, label, state: side ? (i <= cur ? "done" : "todo") : i < cur || (i === cur && st === "Delivered") ? "done" : i === cur ? "current" : "todo", at: when[k] }));
  if (side) steps.push({ k: st, label: st === "Cancelled" ? "Cancelled" : "Returned", state: "bad", at: when[st] });
  const pct = Math.round((cur / (TIMELINE.length - 1)) * 100);
  const circle = { done: "bg-green-600 text-white", current: "bg-plum text-white ring-4 ring-rose/40", todo: "bg-gray-200 text-gray-500", bad: st === "Cancelled" ? "bg-red-600 text-white" : "bg-orange-500 text-white" };
  return (
    <div>
      <div className="h-2 rounded-full bg-gray-200 overflow-hidden mb-5" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Order progress">
        <div className={`h-full rounded-full ${side ? (st === "Cancelled" ? "bg-red-500" : "bg-orange-500") : "bg-green-600"}`} style={{ width: `${side ? Math.max(pct, 8) : pct}%` }} />
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.k} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${circle[s.state]}`} aria-hidden="true">{s.state === "done" ? "✓" : s.state === "bad" ? "✕" : i + 1}</span>
              {i < steps.length - 1 && <span className={`w-0.5 flex-1 min-h-6 ${s.state === "done" ? "bg-green-600" : "bg-gray-200"}`} />}
            </div>
            <div className="pb-5">
              <p className={`font-medium leading-8 ${s.state === "todo" ? "text-gray-400" : s.state === "current" ? "text-plum" : ""}`}>
                {s.label}{s.state === "current" && <span className="ml-2 text-xs bg-plum text-white rounded-full px-2 py-0.5 align-middle">Current</span>}
              </p>
              {s.at && s.state !== "todo" && <p className="text-xs text-ink/60 -mt-1">{fmtDate(s.at)}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
