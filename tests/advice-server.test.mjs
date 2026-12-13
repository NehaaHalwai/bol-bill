import assert from "node:assert/strict";
import { createAdviceRoute, createAdviceLimit } from "../server/advice.js";

process.env.SARVAM_API_KEY = "placeholder-advice-key";
const input = { language: "hi", numbers: { fastSelling: [5], daysOfStock: [2], slowStock: [7], largeDues: [8000], bestDay: { day: 1, amount: 900 }, pendingTotal: 8000 }, name: "Ramesh Secret", phone: "9999999999", bills: [{ total: 100000 }] };
let captured;
const route = createAdviceRoute({ fetcher: async (url, init) => {
  captured = { url, init };
  return new Response(JSON.stringify({ choices: [{ message: { content: "5 सामान बिके, इन्हें पास रखें।\nबाकी हिसाब देखें।\nसोमवार तैयारी रखें।" } }] }), { status: 200 });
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

let clock = 100, limitedStatus = 200, nextCount = 0;
const limiter = createAdviceLimit({ max: 1, windowMs: 1000, now: () => clock });
const limitRes = { status(n) { limitedStatus = n; return this; }, json() { return this; } };
limiter({ ip: "test-ip" }, limitRes, () => nextCount++);
limiter({ ip: "test-ip" }, limitRes, () => nextCount++);
assert.equal(nextCount, 1);
assert.equal(limitedStatus, 429);
clock += 1001;
limiter({ ip: "test-ip" }, limitRes, () => nextCount++);
assert.equal(nextCount, 2, "rate limit expires after its window");

const noKey = process.env.SARVAM_API_KEY;
delete process.env.SARVAM_API_KEY;
let noKeyCalls = 0, noKeyStatus = 200;
await createAdviceRoute({ fetcher: async () => { noKeyCalls++; } })({ body: input }, { status(n) { noKeyStatus = n; return this; }, json() { return this; } });
process.env.SARVAM_API_KEY = noKey;
assert.equal(noKeyCalls, 0);
assert.equal(noKeyStatus, 502);
console.log("PASS advice endpoint uses Sarvam 105B, strips personal fields, rejects invented numbers, and safely falls back");
