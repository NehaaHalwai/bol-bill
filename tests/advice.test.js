const assert = require("assert");
const Stock = require("../src/stock.js");
const Stats = require("../src/stats.js");
const I18N = require("../src/i18n.js");
const Advice = require("../src/advice.js");
const now = new Date(2026, 0, 12, 12).getTime();
const item = { id: "wire", name: "Copper wire", unit: "m", low: 3 };
const slowItem = { id: "old", name: "Old stock", unit: "piece", low: 1 };
const moves = [
  { item: "wire", type: "buy", qty: 20, rate: 10, ts: now - 35 * 86400000 },
  { item: "wire", type: "sell", qty: 4, rate: 20, ts: now - 6 * 86400000 },
  { item: "wire", type: "sell", qty: 4, rate: 20, ts: now - 3 * 86400000 },
  { item: "wire", type: "sell", qty: 4, rate: 20, ts: now - 86400000 },
  { item: "old", type: "buy", qty: 5, rate: 30, ts: now - 60 * 86400000 },
];
const bills = [
  { name: "Ramesh Private", total: 10000, paid: 1000, ts: now - 1 },
  { name: "Hidden Cancelled", total: 99000, paid: 0, cancelled: true, ts: now },
];
const computed = Advice.compute({ items: [item, slowItem], moves, bills, now, lang: "en" }, { Stock, Stats, I18N });
assert.equal(computed.insights.fastSelling[0].name, "Copper wire");
assert.ok(Math.abs(computed.insights.runningLow[0].daysLeft - (8 * 7 / 12)) < 0.001);
assert.equal(computed.insights.slowStock[0].name, "Old stock");
assert.equal(computed.insights.largeDues[0].name, "Ramesh Private");
assert.equal(computed.insights.bestDay.label, "Sunday");
assert.ok(!computed.tips.some(t => t.includes("Hidden Cancelled")));
assert.ok(computed.tips.length > 0);
assert.match(Advice.compute({ items: [item, slowItem], moves, bills, now, lang: "hi" }, { Stock, Stats, I18N }).tips.join(" "), /स्टॉक|कम|बाकी/);
const payload = Advice.payload(computed, "en");
assert.deepEqual(Object.keys(payload).sort(), ["language", "numbers"]);
assert.doesNotMatch(JSON.stringify(payload), /Ramesh|Private|wire|phone|bill/i, "only computed numbers and language leave the app");
const deterministic = computed.tips;
(async () => {
  const unavailable = await Advice.rewrite(payload, deterministic, async () => { throw new Error("offline"); });
  assert.deepEqual(unavailable, deterministic, "network failure keeps local deterministic tips");
  const invented = await Advice.rewrite(payload, deterministic, async () => ({ ok: true, json: async () => ({ ok: true, tips: ["Pay ₹999 today", "Stock check", "Save money"] }) }));
  assert.deepEqual(invented, deterministic, "AI output with an unprovided number is rejected");
  const wordNumber = await Advice.rewrite(payload, deterministic, async () => ({ ok: true, json: async () => ({ ok: true, tips: ["Sell three more", "Stock check", "Call customers"] }) }));
  assert.deepEqual(wordNumber, deterministic, "spelled-out invented numbers are rejected too");
  const accepted = await Advice.rewrite(payload, deterministic, async () => ({ ok: true, json: async () => ({ ok: true, tips: ["Review ₹9000 dues", "Wire stock is low", "Try selling more"] }) }));
  assert.equal(accepted[0], "Review ₹9000 dues");
  let sent;
  await Advice.rewrite(payload, deterministic, async (_url, init) => { sent = { url: _url, init }; return { ok: false }; });
  assert.equal(sent.url, "/api/advice");
  assert.deepEqual(Object.keys(JSON.parse(sent.init.body)).sort(), ["language", "numbers"]);
  assert.doesNotMatch(sent.init.body, /Ramesh|Copper wire|placeholder-advice-key/);
  console.log("PASS deterministic advisor, numeric-only request and safe rewrite fallback");
})().catch(e => { console.error(e); process.exitCode = 1; });
