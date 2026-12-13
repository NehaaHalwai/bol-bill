import express from "express";
import multer from "multer";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { transcribe, provider } from "./stt.js";
import { createSttRoute } from "./stt-route.js";
import { createSttLimiter } from "./stt-limit.js";
import { createAdviceRoute, createAdviceLimit } from "./advice.js";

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
app.use(express.json({ limit: "8kb" }));
const upload = multer({ limits: { fileSize: 2 * 1024 * 1024 } });

// Protect the public demo's speech credits: per-IP and daily caps.
const limit = createSttLimiter();

app.get("/api/health", (_req, res) =>
  res.json({ stt: provider() != "none", provider: provider() }),
);
app.post("/api/stt", limit, (req, res, next) => upload.single("audio")(req, res, (error) => {
  if (error) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ ok: false, code: "INVALID_AUDIO" });
  next();
}), createSttRoute(transcribe));
app.post("/api/advice", createAdviceLimit(), createAdviceRoute());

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
