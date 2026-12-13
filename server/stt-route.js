export function createSttRoute(transcribe) {
  return async (req, res) => {
    if (!req.file || !req.file.buffer?.length) return res.status(400).json({ ok: false, code: "NO_AUDIO" });
    let keyterms = [];
    try {
      const value = JSON.parse(req.body?.keyterms || "[]");
      if (Array.isArray(value)) keyterms = value.filter((term) => typeof term === "string").map((term) => term.slice(0, 64)).slice(0, 50);
    } catch {}
    const lang = ["hi-IN", "mr-IN", "en-IN"].includes(req.body?.lang) ? req.body.lang : undefined;
    try {
      const result = await transcribe(req.file.buffer, req.file.mimetype, { lang, keyterms });
      return res.json({ ok: true, text: result.text, provider: result.provider, ms: result.ms });
    } catch {
      return res.status(503).json({ ok: false, code: "STT_UNAVAILABLE" });
    }
  };
}
