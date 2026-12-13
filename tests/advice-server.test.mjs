import assert from "node:assert/strict";
import { createAdviceRoute } from "../server/advice.js";

process.env.SARVAM_API_KEY = "placeholder-advice-key";
const input = { language: "hi", numbers: { fastSelling: [{ qty: 5, amount: 100 }], daysOfStock: [2], slowStock: [7], largeDues: [8000], bestDay: { day: 1, amount: 900 } }, name: "Ramesh Secret", phone: "9999999999", bills: [{ total: 100000 }] };
let captured;
const route = createAdviceRoute({ fetcher: async (url, init) => {
  captured = { url, init };
  return new Response(JSON.stringify({ choices: [{ message: { content: "पाँच तार जल्दी मँगाएँ।\nबाकी देख लें।\nसोमवार अच्छा रहा।" } }] }), { status: 200 });
} });
let status = 200, body;
await route({ body: input }, { status(n) { status = n; return this; }, json(v) { body = v; return this; } });
assert.equal(status, 200);
assert.equal(captured.url, "https://api.sarvam.ai/v2/chat/completions");
assert.equal(captured.init.headers["api-subscription-key"], process.env.SARVAM_API_KEY);
assert.equal(JSON.parse(captured.init.body).model, "sarvam-105b");
assert.doesNotMatch(captured.init.body, /Ramesh|Secret|9999999999|100000/);
assert.ok(!captured.init.body.includes(process.env.SARVAM_API_KEY));
assert.ok(body.ok);

const fallbackRoute = createAdviceRoute({ fetcher: async (_url, init) => {
  assert.equal(init.signal.aborted, false);
  return new Response(JSON.stringify({ choices: [{ message: { content: "₹99999 is guaranteed" } }] }), { status: 200 });
} });
let fallbackStatus = 200, fallback;
await fallbackRoute({ body: input }, { status(n) { fallbackStatus = n; return this; }, json(v) { fallback = v; return this; } });
assert.equal(fallbackStatus, 502, "unsafe or invented-number model output is rejected for local fallback");
assert.deepEqual(fallback, { ok: false, code: "ADVICE_UNAVAILABLE" });

let timeoutMs = 0;
const oldTimeout = AbortSignal.timeout;
AbortSignal.timeout = ms => { timeoutMs = ms; return oldTimeout(ms); };
const timeoutRoute = createAdviceRoute({ fetcher: async () => { throw new Error("timeout"); } });
let timeoutStatus = 200;
await timeoutRoute({ body: input }, { status(n) { timeoutStatus = n; return this; }, json() { return this; } });
AbortSignal.timeout = oldTimeout;
assert.equal(timeoutMs, 6000);
assert.equal(timeoutStatus, 502);

const noKey = process.env.SARVAM_API_KEY;
delete process.env.SARVAM_API_KEY;
let noKeyCalls = 0, noKeyStatus = 200;
await createAdviceRoute({ fetcher: async () => { noKeyCalls++; } })({ body: input }, { status(n) { noKeyStatus = n; return this; }, json() { return this; } });
process.env.SARVAM_API_KEY = noKey;
assert.equal(noKeyCalls, 0);
assert.equal(noKeyStatus, 502);
console.log("PASS advice endpoint uses Sarvam 105B, strips personal fields, rejects invented numbers, and safely falls back");
