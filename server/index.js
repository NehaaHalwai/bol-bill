import express from "express";
import multer from "multer";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { transcribe, provider } from "./stt.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const builtRoot = path.join(root, "www");
const publicRoot = existsSync(builtRoot) ? builtRoot : root;
const app = express();
app.set("trust proxy", 1);
// The Android app runs from https://localhost (Capacitor), so allow that origin to call the API.
app.use("/api", (req, res, next) => {
  const o = req.headers.origin;
  if (o && /^(https?|capacitor):\/\/localhost(:\d+)?$/.test(o))
    res.set({
      "Access-Control-Allow-Origin": o,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      Vary: "Origin",
    });
  if (req.method == "OPTIONS") return res.sendStatus(204);
  next();
});
const upload = multer({ limits: { fileSize: 2 * 1024 * 1024 } });

// Protect the public demo's speech credits: per-IP and daily caps.
const hits = new Map();
let day = new Date().toDateString(),
  used = 0;
function limit(req, res, next) {
  const now = Date.now(),
    recent = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 20)
    return res
      .status(429)
      .json({ error: "Bahut zyada requests. 1 minute ruko." });
  recent.push(now);
  hits.set(req.ip, recent);
  if (new Date().toDateString() !== day) {
    day = new Date().toDateString();
    used = 0;
  }
  if (++used > (+process.env.STT_DAILY_LIMIT || 400))
    return res
      .status(429)
      .json({ error: "Aaj ki cloud voice limit poori. Browser mic use karo." });
  next();
}

app.get("/api/health", (_req, res) =>
  res.json({ stt: provider() != "none", provider: provider() }),
);
app.post("/api/stt", limit, upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "no audio" });
  let keyterms = [];
  try {
    keyterms = JSON.parse(req.body.keyterms || "[]")
      .filter((k) => typeof k == "string")
      .slice(0, 50);
  } catch (e) {}
  const mode = ["translit", "codemix", "transcribe"].includes(req.body.mode)
    ? req.body.mode
    : "translit";
  const lang = /^[a-z]{2,3}-IN$/.test(req.body.lang || "")
    ? req.body.lang
    : undefined;
  try {
    res.json(
      await transcribe(req.file.buffer, req.file.mimetype, {
        mode,
        lang,
        keyterms,
      }),
    );
  } catch (e) {
    res.status(e.code || 500).json({ error: e.message });
  }
});

app.get("/sw.js", (_req, res) => {
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.join(publicRoot, "sw.js"));
});
app.get("/manifest.json", (_req, res) => {
  res.type("application/manifest+json");
  res.sendFile(path.join(publicRoot, "manifest.json"));
});
app.use("/icons", express.static(path.join(publicRoot, "icons")));
app.use("/src", express.static(path.join(publicRoot, "src")));
app.use("/fonts", express.static(path.join(publicRoot, "fonts")));
app.get("/", (_req, res) => res.sendFile(path.join(publicRoot, "index.html")));
app.get("/download", (_req, res) => res.sendFile(path.join(publicRoot, "download.html")));
app.listen(process.env.PORT || 3000, () =>
  console.log("Bol-Bill listening on " + (process.env.PORT || 3000)),
);
