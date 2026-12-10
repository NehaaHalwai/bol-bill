// Speech-to-text providers behind one function. Free default: Groq-hosted Whisper. Paid option later: Sarvam.
import { transcribe as sarvam } from "./sarvam.js";
const LANG = { "hi-IN": "hi", "mr-IN": "mr", "en-IN": "en" };
export const provider = () =>
  process.env.STT_PROVIDER ||
  (process.env.GROQ_API_KEY
    ? "groq"
    : process.env.SARVAM_API_KEY
      ? "sarvam"
      : "none");
// Whisper sometimes "hears" these on silence or noise. Never turn them into a bill.
const PHANTOM =
  /^\s*(thank you\.?|thanks for watching\.?|धन्यवाद\.?|शुक्रिया\.?|subtitles? by .*|\.+)\s*$/i;
async function groq(buf, mime, { lang, keyterms = [] } = {}) {
  const ext = /mp4|m4a|aac/.test(mime)
    ? "m4a"
    : /ogg/.test(mime)
      ? "ogg"
      : /wav/.test(mime)
        ? "wav"
        : /mpeg|mp3/.test(mime)
          ? "mp3"
          : "webm";
  const form = new FormData();
  form.append("file", new Blob([buf], { type: mime }), "speech." + ext);
  form.append("model", process.env.GROQ_STT_MODEL || "whisper-large-v3");
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  if (LANG[lang]) form.append("language", LANG[lang]);
  if (keyterms.length) form.append("prompt", keyterms.join(", ").slice(0, 400)); // vocabulary hint only (names, trade words)
  const r = await fetch(
    process.env.GROQ_URL ||
      "https://api.groq.com/openai/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY },
      body: form,
    },
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Object.assign(
      new Error(j?.error?.message || "speech service error"),
      { code: r.status == 429 ? 429 : 502 },
    );
  const segs = j.segments || [],
    silent =
      segs.length > 0 && segs.every((s) => (s.no_speech_prob ?? 0) > 0.6);
  const text = (j.text || "").trim();
  return {
    transcript: silent || PHANTOM.test(text) ? "" : text,
    language: lang || null,
    provider: "groq",
  };
}
export async function transcribe(buf, mime = "audio/webm", opts = {}) {
  const p = provider();
  if (p == "groq" && process.env.GROQ_API_KEY) return groq(buf, mime, opts);
  if (p == "sarvam" && process.env.SARVAM_API_KEY)
    return {
      ...(await sarvam(buf, mime, { mode: "translit", ...opts })),
      provider: "sarvam",
    };
  throw Object.assign(new Error("key not set"), { code: 503 });
}
