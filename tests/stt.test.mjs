import assert from "node:assert/strict";
import { transcribe } from "../server/stt.js";
import { createSttRoute } from "../server/stt-route.js";
import { createSttLimiter } from "../server/stt-limit.js";

process.env.SARVAM_API_KEY = "placeholder-sarvam-key";
process.env.GROQ_API_KEY = "placeholder-groq-key";
const audio = Buffer.from("mock audio bytes");
const response = (body, status = 200) => new Response(JSON.stringify(body), { status });
let calls;
const withFetch = async (fn, test) => {
  const old = globalThis.fetch;
  calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return fn(String(url), init, calls.length); };
  try { await test(); } finally { globalThis.fetch = old; }
};
const recognize = () => transcribe(audio, "audio/webm", { lang: "mr-IN", keyterms: ["wiring", "fan"] });

const originalTimeout = AbortSignal.timeout;
let timeoutMs = 0;
AbortSignal.timeout = (ms) => { timeoutMs = ms; return originalTimeout(ms); };

await withFetch((_url) => response({ transcript: "Namaskar" }), async () => {
  const result = await recognize();
  assert.deepEqual({ ok: result.ok, text: result.text, provider: result.provider }, { ok: true, text: "Namaskar", provider: "sarvam" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.sarvam.ai/speech-to-text");
  assert.equal(calls[0].init.headers["api-subscription-key"], process.env.SARVAM_API_KEY);
  const form = calls[0].init.body;
  assert.equal(form.get("model"), "saaras:v4");
  assert.equal(form.get("mode"), "codemix");
  assert.equal(form.has("language_code"), false, "omitting language_code enables automatic detection");
  assert.deepEqual(JSON.parse(form.get("keyterms")), ["wiring", "fan"]);
  assert.equal(timeoutMs, 8000);
  const route = createSttRoute(transcribe);
  let payload;
  await route({ file: { buffer: audio, mimetype: "audio/webm" }, body: { lang: "mr-IN" } }, { json(value) { payload = value; return this; }, status() { return this; } });
  assert.deepEqual(Object.keys(payload).sort(), ["ms", "ok", "provider", "text"]);
  assert.equal(payload.ok, true);
});
AbortSignal.timeout = originalTimeout;
console.log("PASS Sarvam success uses documented saaras:v4 codemix and auto language detection");

await withFetch((url, init) => {
  if (url.includes("sarvam.ai")) { assert.ok(init.signal); throw Object.assign(new Error("timed out"), { name: "AbortError" }); }
  const form = init.body;
  assert.equal(form.get("model"), "whisper-large-v3");
  assert.equal(form.get("language"), "mr");
  assert.match(form.get("prompt"), /wiring, fan/);
  return response({ text: "Groq text" });
}, async () => {
  const result = await recognize();
  assert.deepEqual({ text: result.text, provider: result.provider }, { text: "Groq text", provider: "groq" });
  assert.equal(calls.length, 2);
});
console.log("PASS Sarvam timeout falls back to Groq with language hint and vocabulary prompt");

await withFetch((url) => url.includes("sarvam.ai") ? response({ message: "rate limited" }, 429) : response({ text: "Recovered" }), async () => {
  const result = await recognize();
  assert.equal(result.text, "Recovered");
  assert.equal(result.provider, "groq");
  assert.equal(calls.length, 2);
});
console.log("PASS Sarvam 429 falls back to Groq");

await withFetch((url) => url.includes("sarvam.ai") ? response({ transcript: "  " }) : response({ text: "Recovered empty" }), async () => {
  const result = await recognize();
  assert.equal(result.text, "Recovered empty");
  assert.equal(result.provider, "groq");
  assert.equal(calls.length, 2);
});
console.log("PASS empty Sarvam transcript falls back to Groq");

await withFetch((_url) => response({ error: "down" }, 503), async () => {
  const route = createSttRoute(transcribe);
  let status = 200, body;
  const res = { status(n) { status = n; return this; }, json(value) { body = value; return this; } };
  await route({ file: { buffer: audio, mimetype: "audio/webm" }, body: {} }, res);
  assert.equal(status, 503);
  assert.deepEqual(body, { ok: false, code: "STT_UNAVAILABLE" });
  assert.equal(calls.length, 2);
  assert.ok(!JSON.stringify(body).includes(process.env.SARVAM_API_KEY));
  assert.ok(!JSON.stringify(body).includes(process.env.GROQ_API_KEY));
});
console.log("PASS both providers failing returns safe 503 response");

const limiter = createSttLimiter({ dailyLimit: 1, now: () => Date.UTC(2026, 11, 13) });
const pass = () => { let next = false, status = 200; const req = { ip: "127.0.0.1" }; const res = { status(n) { status = n; return this; }, json() { return this; } }; limiter(req, res, () => { next = true; }); return { next, status }; };
assert.equal(pass().next, true);
assert.deepEqual(pass(), { next: false, status: 429 });
console.log("PASS daily STT limit blocks requests after one accepted request");

const onceLimit = createSttLimiter({ dailyLimit: 1, now: () => Date.UTC(2026, 11, 13) });
await withFetch((url) => url.includes("sarvam.ai") ? response({ transcript: "" }) : response({ text: "One successful request" }), async () => {
  const route = createSttRoute(transcribe);
  const request = async () => {
    let status = 200, body;
    const res = { status(n) { status = n; return this; }, json(value) { body = value; return this; } };
    let ran = false, operation;
    onceLimit({ ip: "single-request" }, res, () => { ran = true; operation = route({ file: { buffer: audio, mimetype: "audio/webm" }, body: {} }, res); });
    if (operation) await operation;
    return { status, body, ran };
  };
  const first = await request();
  assert.equal(first.ran, true);
  assert.equal(calls.length, 2, "one accepted request makes two provider attempts");
  let blockedStatus = 200;
  onceLimit({ ip: "single-request" }, { status(n) { blockedStatus = n; return this; }, json() { return this; } }, () => assert.fail("limit must stop second request"));
  assert.equal(blockedStatus, 429);
  assert.equal(calls.length, 2, "failover does not consume a second daily request");
});
console.log("PASS one daily-limit unit covers the Sarvam-to-Groq failover chain");

await withFetch((url) => url.includes("sarvam.ai") ? response({ transcript: "PRIVATE TRANSCRIPT" }) : response({ text: "" }), async () => {
  const logs = [], oldLog = console.log, oldError = console.error;
  console.log = (...args) => logs.push(args.join(" ")); console.error = (...args) => logs.push(args.join(" "));
  try { await recognize(); } finally { console.log = oldLog; console.error = oldError; }
  const output = logs.join(" ");
  for (const secret of [process.env.SARVAM_API_KEY, process.env.GROQ_API_KEY, "PRIVATE TRANSCRIPT"]) assert.ok(!output.includes(secret));
});
console.log("PASS no key or transcript is emitted to logs");
