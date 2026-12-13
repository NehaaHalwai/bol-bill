const LANGUAGES = { hi: "Hindi", mr: "Marathi", hg: "Hinglish", en: "English" };
const MAX_METRIC = 1_000_000_000_000;
function cleanList(value, max = 5) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, max).map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n <= MAX_METRIC);
}
export function normalizeAdviceInput(body) {
  if (!body || typeof body !== "object" || !LANGUAGES[body.language] || !body.numbers || typeof body.numbers !== "object") return null;
  const n = body.numbers;
  const bestDay = n.bestDay && Number.isInteger(n.bestDay.day) && n.bestDay.day >= 0 && n.bestDay.day <= 6 && Number.isFinite(n.bestDay.amount) && n.bestDay.amount >= 0 && n.bestDay.amount <= MAX_METRIC
    ? { day: n.bestDay.day, amount: n.bestDay.amount } : null;
  const pendingTotal = Number(n.pendingTotal);
  return {
    language: body.language,
    numbers: {
      fastSelling: cleanList(n.fastSelling), daysOfStock: cleanList(n.daysOfStock), slowStock: cleanList(n.slowStock),
      largeDues: cleanList(n.largeDues), bestDay,
      pendingTotal: Number.isFinite(pendingTotal) && pendingTotal >= 0 && pendingTotal <= MAX_METRIC ? pendingTotal : 0,
    },
  };
}
const numberSet = (numbers) => {
  const out = new Set();
  const visit = (v) => { if (typeof v === "number" && Number.isFinite(v)) out.add(String(v)); else if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v === "object") Object.values(v).forEach(visit); };
  visit(numbers);
  return out;
};
function tipsFrom(content, numbers) {
  if (typeof content !== "string") return null;
  const lines = content.split(/\r?\n/).map((line) => line.replace(/^\s*(?:[-*•]+\s*|\d+[.)]\s*)/, "").trim()).filter(Boolean);
  if (lines.length !== 3 || lines.some((line) => line.length > 180 || /[<>]/.test(line))) return null;
  const allowed = numberSet(numbers);
  const spelledNumber = /(?:^|[^\p{L}])(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|ek|eka|do|don|dono|teen|tin|char|chaar|panch|paanch|pachaas|pachees|chhe|chhah|saha|saat|sat|aath|ath|nau|nav|das|daha|dedh|dhai|saade|sau|hundred|thousand|hazaar|hajar|lakh|crore|शून्य|एक|दो|दोन|तीन|चार|पाँच|पांच|पाच|छह|छः|सहा|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|पन्द्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस|पचास|पच्चीस|दहा|शंभर|हज़ार|हजार|लाख|करोड़|कोटी)(?=$|[^\p{L}])/iu;
  for (const line of lines) {
    const normalized = line.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
    if (spelledNumber.test(normalized)) return null;
    const vals = normalized.match(/\d[\d,]*(?:\.\d+)?/g) || [];
    if (vals.some((value) => !allowed.has(value.replace(/,/g, "")))) return null;
  }
  return lines;
}
export function createAdviceRoute({ fetcher = (...args) => fetch(...args), getKey = () => process.env.SARVAM_API_KEY } = {}) {
  return async (req, res) => {
    const input = normalizeAdviceInput(req.body);
    if (!input) return res.status(400).json({ ok: false, code: "INVALID_ADVICE_INPUT" });
    const key = getKey();
    if (!key) return res.status(502).json({ ok: false, code: "ADVICE_UNAVAILABLE" });
    const prompt = `Rewrite the supplied numeric business signals into exactly three short, practical tips in ${LANGUAGES[input.language]}. Do not invent, calculate, or change any number. Use only numbers that appear in the supplied data, exactly as written. Do not number the tips. Do not add personal details. Return three plain text lines only.`;
    try {
      const response = await fetcher("https://api.sarvam.ai/v2/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-subscription-key": key },
        body: JSON.stringify({ model: "sarvam-105b", temperature: 0, max_tokens: 180, messages: [
          { role: "system", content: prompt }, { role: "user", content: JSON.stringify(input.numbers) },
        ] }),
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return res.status(502).json({ ok: false, code: "ADVICE_UNAVAILABLE" });
      const json = await response.json().catch(() => ({}));
      const tips = tipsFrom(json.choices?.[0]?.message?.content, input.numbers);
      if (!tips) return res.status(502).json({ ok: false, code: "ADVICE_UNAVAILABLE" });
      return res.json({ ok: true, tips });
    } catch {
      return res.status(502).json({ ok: false, code: "ADVICE_UNAVAILABLE" });
    }
  };
}

// A small per-process cap keeps this public, optional rewrite endpoint from being an easy spend trigger.
export function createAdviceLimit({ max = 12, windowMs = 60_000, now = Date.now } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const time = now(), key = String(req.ip || req.socket?.remoteAddress || "unknown");
    let row = hits.get(key);
    if (!row || time >= row.until) row = { count: 0, until: time + windowMs };
    row.count++;
    hits.set(key, row);
    if (hits.size > 5000) for (const [ip, entry] of hits) if (time >= entry.until) hits.delete(ip);
    if (row.count > max) return res.status(429).json({ ok: false, code: "RATE_LIMITED" });
    next();
  };
}
