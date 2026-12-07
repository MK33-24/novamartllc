// Counter / rate-limit storage.
// UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN thakle Redis (multi-server safe).
// Na thakle ek server e memory te kaj korbe.
const mem = (globalThis.__counters ||= new Map());
const hasRedis = () => !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

async function redis(args) {
  const res = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const j = await res.json();
  if (j.error) throw new Error("Redis error: " + j.error);
  return j.result;
}

// Counter +1, window (ms) er prothom bar-e expire set hoy
export async function incrWindow(key, windowMs) {
  if (hasRedis()) {
    const n = await redis(["INCR", key]);
    if (n === 1) await redis(["PEXPIRE", key, String(windowMs)]);
    return n;
  }
  const now = Date.now();
  const e = mem.get(key);
  if (!e || now - e.t >= windowMs) { mem.set(key, { n: 1, t: now }); return 1; }
  e.n++;
  return e.n;
}

export async function getCount(key, windowMs) {
  if (hasRedis()) return Number((await redis(["GET", key])) || 0);
  const e = mem.get(key);
  if (!e || Date.now() - e.t >= windowMs) return 0;
  return e.n;
}

export async function clearKey(key) {
  if (hasRedis()) return redis(["DEL", key]);
  mem.delete(key);
}
