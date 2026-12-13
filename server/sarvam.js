// Sarvam REST contract: multipart /speech-to-text, api-subscription-key header.
export async function transcribe(
  buf,
  mime = "audio/webm",
  { keyterms = [] } = {},
) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw Object.assign(new Error("key not set"), { code: 503 });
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
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  if (keyterms.length)
    form.append("keyterms", JSON.stringify(keyterms.slice(0, 50).map((term) => String(term).slice(0, 64))));
  const r = await fetch(
    process.env.SARVAM_URL || "https://api.sarvam.ai/speech-to-text",
    {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: form,
      signal: AbortSignal.timeout(8000),
    },
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("Sarvam speech request failed"), { code: r.status });
  return { transcript: typeof j.transcript === "string" ? j.transcript : "", language: j.language_code || null };
}
