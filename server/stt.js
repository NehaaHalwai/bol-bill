import { transcribe as sarvam } from "./sarvam.js";

const LANG = { "hi-IN": "hi", "mr-IN": "mr", "en-IN": "en" };
const PHANTOM =
  /^\s*(thank you\.?|thanks for watching\.?|धन्यवाद\.?|शुक्रिया\.?|subtitles? by .*|\.+)\s*$/i;
const unavailable = () => Object.assign(new Error("speech unavailable"), { code: 503 });

export const provider = () => {
  const configured = [process.env.SARVAM_API_KEY && "sarvam", process.env.GROQ_API_KEY && "groq"].filter(Boolean);
  return configured.length ? configured.join(" → ") : "none";
};

async function groq(buf, mime, { lang, keyterms = [] } = {}) {
  if (!process.env.GROQ_API_KEY) throw unavailable();
  const ext = /mp4|m4a|aac/.test(mime) ? "m4a" : /ogg/.test(mime) ? "ogg" : /wav/.test(mime) ? "wav" : /mpeg|mp3/.test(mime) ? "mp3" : "webm";
  const form = new FormData();
  form.append("file", new Blob([buf], { type: mime }), "speech." + ext);
  form.append("model", "whisper-large-v3");
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  if (LANG[lang]) form.append("language", LANG[lang]);
  if (keyterms.length) form.append("prompt", keyterms.join(", ").slice(0, 400));
  const response = await fetch(process.env.GROQ_URL || "https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY },
    body: form,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw unavailable();
  const json = await response.json().catch(() => ({}));
  const segments = json.segments || [];
  const silent = segments.length > 0 && segments.every((segment) => (segment.no_speech_prob ?? 0) > 0.6);
  const text = String(json.text || "").trim();
  return silent || PHANTOM.test(text) ? "" : text;
}

async function groqFallback(buf, mime, opts) {
  try {
    const text = await groq(buf, mime, opts);
    if (text) return text;
  } catch {}
  throw unavailable();
}

export async function transcribe(buf, mime = "audio/webm", opts = {}) {
  const started = Date.now();
  if (!Buffer.isBuffer(buf) || !buf.length) throw unavailable();
  if (process.env.SARVAM_API_KEY) {
    try {
      const result = await sarvam(buf, mime, { ...opts, mode: "codemix" });
      const text = String(result.transcript || "").trim();
      if (text) return { ok: true, text, provider: "sarvam", ms: Date.now() - started };
    } catch {}
  }
  const text = await groqFallback(buf, mime, opts);
  return { ok: true, text, provider: "groq", ms: Date.now() - started };
}
