// Inventory calculations are pure: the move ledger is the only source of stock.
(function (root) {
  const finite = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
  const idOf = (item) => typeof item === "string" ? item : item && item.id;
  const movesFor = (item, moves) => (moves || []).filter((m) => m && m.item === idOf(item) && ["buy", "sell", "adjust"].includes(m.type));
  const stockLeft = (item, moves = []) => movesFor(item, moves).reduce((n, m) => n + (m.type === "buy" ? Math.abs(finite(m.qty)) : m.type === "sell" ? -Math.abs(finite(m.qty)) : finite(m.qty)), 0);
  const averageCost = (item, moves = [], asOf = Infinity) => {
    const buys = movesFor(item, moves).filter((m) => m.type === "buy" && finite(m.qty) > 0 && finite(m.ts) <= asOf);
    const qty = buys.reduce((s, m) => s + finite(m.qty), 0);
    return qty ? buys.reduce((s, m) => s + finite(m.qty) * Math.max(0, finite(m.rate)), 0) / qty : null;
  };
  const startOf = (period, now) => {
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    if (period === "today" || !period) return d.getTime();
    if (period === "7d") { d.setDate(d.getDate() - 6); return d.getTime(); }
    if (period === "week") { d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
    if (period === "month") { d.setDate(1); return d.getTime(); }
    return -Infinity;
  };
  const inPeriod = (m, period, now) => Number(m.ts) >= startOf(period, now);
  function bestSellers(period = "all", moves = [], items = [], now = Date.now()) {
    const rows = new Map();
    for (const m of moves || []) if (m.type === "sell" && inPeriod(m, period, now)) {
      const r = rows.get(m.item) || { id: m.item, qty: 0, amount: 0 };
      r.qty += Math.abs(finite(m.qty)); r.amount += Math.abs(finite(m.qty)) * Math.max(0, finite(m.rate)); rows.set(m.item, r);
    }
    return [...rows.values()].map((r) => ({ ...r, name: (items.find((i) => i.id === r.id) || {}).name || r.id }))
      .sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name));
  }
  function lowStock(items = [], moves = []) { return (items || []).filter((i) => stockLeft(i, moves) <= Math.max(0, finite(i.low))); }
  function profit(period = "all", moves = [], items = [], now = Date.now()) {
    return (moves || []).filter((m) => m.type === "sell" && inPeriod(m, period, now)).reduce((sum, m) => {
      const cost = averageCost(m.item, moves, finite(m.ts));
      return cost == null ? sum : sum + Math.abs(finite(m.qty)) * (finite(m.rate) - cost);
    }, 0);
  }
  function salesByDay(moves = [], days = 7, now = Date.now(), itemId) {
    const count = Math.max(1, Math.floor(finite(days)) || 7), today = new Date(now); today.setHours(0,0,0,0);
    const out = Array(count).fill(0);
    for (const m of moves || []) if (m.type === "sell" && (!itemId || m.item === itemId)) {
      const d = new Date(finite(m.ts)); d.setHours(0,0,0,0);
      const ix = Math.floor((d - today) / 86400000) + count - 1;
      if (ix >= 0 && ix < count) out[ix] += Math.abs(finite(m.qty)) * Math.max(0, finite(m.rate));
    }
    return out;
  }
  function qtySoldByDay(moves = [], days = 7, now = Date.now(), itemId) {
    const count = Math.max(1, Math.floor(finite(days)) || 7), today = new Date(now); today.setHours(0,0,0,0);
    const out = Array(count).fill(0);
    for (const m of moves || []) if (m.type === "sell" && (!itemId || m.item === itemId)) {
      const d = new Date(finite(m.ts)); d.setHours(0,0,0,0);
      const ix = Math.floor((d - today) / 86400000) + count - 1;
      if (ix >= 0 && ix < count) out[ix] += Math.abs(finite(m.qty));
    }
    return out;
  }
  function profitByDay(moves = [], days = 7, now = Date.now()) {
    const count = Math.max(1, Math.floor(finite(days)) || 7), today = new Date(now); today.setHours(0,0,0,0);
    const out = Array(count).fill(0);
    for (const m of moves || []) if (m.type === "sell") {
      const d = new Date(finite(m.ts)); d.setHours(0,0,0,0);
      const ix = Math.floor((d - today) / 86400000) + count - 1;
      const cost = averageCost(m.item, moves, finite(m.ts));
      if (ix >= 0 && ix < count && cost != null) out[ix] += Math.abs(finite(m.qty)) * (finite(m.rate) - cost);
    }
    return out;
  }
  function salesByWeekday(moves = [], now = Date.now(), days = 30) {
    const start = new Date(now); start.setHours(0,0,0,0); start.setDate(start.getDate() - Math.max(1, Math.floor(finite(days))) + 1);
    const out = Array(7).fill(0);
    for (const m of moves || []) if (m.type === "sell" && finite(m.ts) >= start.getTime() && finite(m.ts) <= now) {
      out[new Date(finite(m.ts)).getDay()] += Math.abs(finite(m.qty)) * Math.max(0, finite(m.rate));
    }
    return out;
  }
  function valueInStock(items = [], moves = []) { return (items || []).reduce((sum, i) => sum + Math.max(0, stockLeft(i, moves)) * (averageCost(i, moves) || 0), 0); }
  function canSell(item, moves, qty) { const available = stockLeft(item, moves), shortage = Math.max(0, finite(qty) - available); return { ok: shortage === 0 && finite(qty) > 0, available, shortage }; }
  const starterItems = (trade) => ({
    Electrician: ["Wire", "Switch", "Socket", "LED bulb", "MCB"], Plumber: ["PVC pipe", "Tap", "Elbow", "Teflon tape"],
    Tailor: ["Thread", "Buttons", "Zip", "Lining cloth"], Carpenter: ["Screw", "Hinge", "Wood plank"],
    Mechanic: ["Engine oil", "Spark plug", "Brake shoe"],
  }[trade] || []).map((name) => ({ name, unit: "piece", low: 1 }));
  function parseCommand(raw, items = []) {
    let x = String(raw || "").toLowerCase();
    if (typeof root.deva === "function") x = root.deva(x);
    x = x.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/[,₹]/g, " ").replace(/sabase/g, "sabse").replace(/jayada/g, "zyada").replace(/\s+/g, " ").trim();
    if (/sabse zyada kya bika|sabse zyada kya bikta|sarvat jast kay vikle|sarvat jast kay vikale|what sold (?:the )?most|best selling|सर्वात जास्त काय विकले/.test(x)) return { intent: "bestSellers" };
    if (/kya khatam ho raha|kya khatm ho raha|kay sampat|what is (?:running low|low)|running out|काय संपत|क्या खत्म हो रहा/.test(x)) return { intent: "lowStock" };
    const query = x.match(/(?:kitne|kitane|kitna|kiti|how many|how much|कितने|कितना|किती)\s+(.+?)\s+(?:bache|bacha|shillak|left|remain|बचे|बचा|शिल्लक)/);
    if (query) { const item = findItem(query[1], items); return item ? { intent: "stock", item: item.id, itemName: item.name } : { intent: "stock", itemName: query[1].trim() }; }
    const verb = x.match(/\b(kharide|kharida|kharidi|kharedi|खरीदे|खरीदा|खरेदी|purchased|purchase|bought|buy|becha|bechi|vikla|vikale|vikri|बेचा|बेची|विकले|sold|sell)\b/);
    if (!verb) return { intent: null };
    const intent = /bech|vik|बेच|विक|sold|sell/.test(verb[1]) ? "sell" : "buy";
    const before = x.slice(0, verb.index).trim(), after = x.slice(verb.index + verb[0].length).trim();
    const qm = before.match(/(?:^|\s)(\d+(?:\.\d+)?)\s+(.+)$/);
    const qty = qm ? Number(qm[1]) : null;
    const candidate = qm ? qm[2] : before;
    const item = findItem(candidate.replace(/\b(?:ko|ka|ki|ke|ne|maal)\b/g, " ").trim(), items);
    const allAfterNums = after.match(/\d+(?:\.\d+)?/g) || [];
    const rate = allAfterNums.length ? Number(allAfterNums[allAfterNums.length - 1]) : null;
    const cm = after.match(/^(?:to\s+)?(.+?)\s+(?:ko|la|at)\b/);
    const customer = intent === "sell" && cm ? cm[1].trim().replace(/^./, (c) => c.toUpperCase()) : "";
    const missing = [];
    if (!item) missing.push("item"); if (!(qty > 0)) missing.push("qty"); if (!(rate >= 0) || rate === null) missing.push("rate");
    return { intent, item: item && item.id, itemName: item && item.name || candidate, qty, rate, customer, total: qty != null && rate != null ? qty * rate : null, missing };
  }
  function findItem(name, items) {
    const q = String(name || "").toLowerCase().trim().replace(/\s+/g, " ");
    const singular = q.replace(/s$/, "");
    const matches = (items || []).filter((i) => i.name.toLowerCase() === q || i.name.toLowerCase() === singular || q.includes(i.name.toLowerCase()) || i.name.toLowerCase().includes(q));
    return matches.length === 1 ? matches[0] : null;
  }
  const api = { stockLeft, averageCost, bestSellers, lowStock, profit, salesByDay, qtySoldByDay, profitByDay, salesByWeekday, valueInStock, canSell, starterItems, parseCommand };
  root.Stock = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
