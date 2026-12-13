export function createSttLimiter({ dailyLimit = () => +process.env.STT_DAILY_LIMIT || 400, now = () => Date.now() } = {}) {
  const hits = new Map();
  let day = new Date(now()).toDateString(), used = 0;
  return function limit(req, res, next) {
    const current = now();
    const recent = (hits.get(req.ip) || []).filter((time) => current - time < 60000);
    if (recent.length >= 20) return res.status(429).json({ ok: false, code: "RATE_LIMITED" });
    recent.push(current);
    hits.set(req.ip, recent);
    const today = new Date(current).toDateString();
    if (today !== day) { day = today; used = 0; }
    if (used >= Number(typeof dailyLimit === "function" ? dailyLimit() : dailyLimit))
      return res.status(429).json({ ok: false, code: "STT_DAILY_LIMIT" });
    used++;
    next();
  };
}
