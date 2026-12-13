// Local-first, deterministic business tips. The rewrite payload intentionally has no customer or item labels.
(function (root) {
  const t = (key, lang, vars) => root.I18N ? root.I18N.t(key, lang, vars) : key;
  const dayName = (day, lang) => root.I18N ? root.I18N.formatDate(new Date(2026, 0, 4 + day), lang, { weekday: "long" }) : String(day);
  function compute({ items = [], moves = [], bills = [], now = Date.now(), lang = "hg" } = {}, deps = {}) {
    const Stock = deps.Stock || root.Stock, Stats = deps.Stats || root.Stats, I18N = deps.I18N || root.I18N;
    if (!Stock || !Stats) throw new Error("Advisor requires stock and stats calculators");
    const fastSelling = Stock.bestSellers("7d", moves, items, now).slice(0, 3).map((x) => ({ id: x.id, name: x.name, qty: x.qty }));
    const lowItems = items.map((item) => {
      const qty = Stock.stockLeft(item, moves), sold = Stock.qtySoldByDay(moves, 7, now, item.id).reduce((a, b) => a + b, 0);
      const daysLeft = sold > 0 ? Math.max(0, qty) * 7 / sold : null;
      return { id: item.id, name: item.name, qty, daysLeft };
    }).filter((x) => x.qty <= (items.find((i) => i.id === x.id).low || 0) || (x.daysLeft != null && x.daysLeft <= 14));
    const monthIds = new Set(Stock.bestSellers("month", moves, items, now).map((x) => x.id));
    const slowStock = items.map((item) => ({ id: item.id, name: item.name, qty: Stock.stockLeft(item, moves) }))
      .filter((x) => x.qty > 0 && !monthIds.has(x.id)).slice(0, 3);
    const pendingTotal = Stats.pendingTotal(bills), largeThreshold = Math.max(5000, pendingTotal * 0.2);
    const largeDues = Stats.owers(bills).filter((x) => x.amount >= largeThreshold).slice(0, 3).map((x) => ({ name: x.name, amount: x.amount }));
    const weekdays = Stock.salesByWeekday(moves, now, 30);
    const bestAmount = Math.max(0, ...weekdays), bestDayIndex = bestAmount > 0 ? weekdays.indexOf(bestAmount) : null;
    const bestDay = bestDayIndex == null ? null : { day: bestDayIndex, amount: bestAmount, label: dayName(bestDayIndex, lang) };
    const insights = { fastSelling, runningLow: lowItems, slowStock, largeDues, bestDay, pendingTotal };
    const money = (n) => Number(n || 0).toLocaleString("en-IN");
    const tips = [];
    if (fastSelling.length) tips.push(t("advice.fast", lang, { item: fastSelling[0].name, qty: money(fastSelling[0].qty) }));
    if (lowItems.length) tips.push(t(lowItems[0].daysLeft == null ? "advice.low" : "advice.lowDays", lang, { item: lowItems[0].name, days: lowItems[0].daysLeft == null ? "" : money(Math.ceil(lowItems[0].daysLeft)), qty: money(lowItems[0].qty) }));
    if (slowStock.length) tips.push(t("advice.slow", lang, { item: slowStock[0].name, qty: money(slowStock[0].qty) }));
    if (largeDues.length) tips.push(t("advice.dues", lang, { customer: largeDues[0].name, amount: money(largeDues[0].amount) }));
    if (bestDay) tips.push(t("advice.day", lang, { day: bestDay.label, amount: money(bestDay.amount) }));
    if (!tips.length) tips.push(t("advice.empty", lang));
    const numbers = {
      fastSelling: fastSelling.map((x) => x.qty),
      daysOfStock: lowItems.filter((x) => x.daysLeft != null).map((x) => Math.ceil(x.daysLeft)),
      slowStock: slowStock.map((x) => x.qty),
      largeDues: largeDues.map((x) => x.amount),
      bestDay: bestDay ? { day: bestDay.day, amount: bestDay.amount } : null,
      pendingTotal,
    };
    return { insights, numbers, tips };
  }
  function payload(computed, language = "hg") {
    return { language: ["hi", "mr", "hg", "en"].includes(language) ? language : "hg", numbers: computed.numbers };
  }
  const normalizeNumber = (value) => String(value).replace(/,/g, "").replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  const spelledNumber = /(?:^|[^\p{L}])(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|ek|eka|do|don|dono|teen|tin|char|chaar|panch|paanch|pachaas|pachees|chhe|chhah|saha|saat|sat|aath|ath|nau|nav|das|daha|dedh|dhai|saade|sau|hundred|thousand|hazaar|hajar|lakh|crore|शून्य|एक|दो|दोन|तीन|चार|पाँच|पांच|पाच|छह|छः|सहा|सात|आठ|नौ|दस|ग्यारह|बारह|तेरह|चौदह|पंद्रह|पन्द्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस|पचास|पच्चीस|पाच|दहा|शंभर|हज़ार|हजार|लाख|करोड़|कोटी)(?=$|[^\p{L}])/iu;
  function hasOnlyGivenNumbers(text, payloadData) {
    const allowed = new Set();
    const collect = (v) => { if (typeof v === "number" && Number.isFinite(v)) allowed.add(normalizeNumber(v)); else if (Array.isArray(v)) v.forEach(collect); else if (v && typeof v === "object") Object.values(v).forEach(collect); };
    collect(payloadData.numbers);
    const normalized = String(text).replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
    if (spelledNumber.test(normalized)) return false;
    const found = normalized.match(/(?:₹\s*)?\b\d[\d,]*(?:\.\d+)?\b/g) || [];
    return found.every((n) => allowed.has(normalizeNumber(n.replace(/^₹\s*/, ""))));
  }
  async function rewrite(payloadData, fallback, fetcher = root.fetch, endpoint = (root.window && root.window.BB_API || "") + "/api/advice") {
    try {
      const response = await fetcher(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payloadData) });
      if (!response.ok) return fallback;
      const result = await response.json();
      if (!result || result.ok !== true || !Array.isArray(result.tips) || result.tips.length !== 3) return fallback;
      const tips = result.tips.map((x) => String(x).trim()).filter((x) => x.length > 0 && x.length <= 180);
      return tips.length === 3 && hasOnlyGivenNumbers(tips.join(" "), payloadData) ? tips : fallback;
    } catch { return fallback; }
  }
  const api = { compute, payload, rewrite, hasOnlyGivenNumbers };
  root.Advice = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
