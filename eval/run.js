// Compare speech engines on YOUR recordings.  Usage:  GROQ_API_KEY=... node eval/run.js   (add SARVAM_API_KEY to include it)
// Put recordings in eval/audio/ named like 01_quiet.m4a / 01_noisy.webm (id = "id" in utterances.json).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { transcribe } from "../server/stt.js";
const here = path.dirname(fileURLToPath(import.meta.url)),
  ctx = vm.createContext({});
["numbers", "deva", "parser"].forEach((f) =>
  vm.runInContext(
    fs.readFileSync(path.join(here, "../src", f + ".js"), "utf8"),
    ctx,
  ),
);
const parse = (t) => {
  ctx.__t = t;
  return JSON.parse(JSON.stringify(vm.runInContext("parse(deva(__t))", ctx)));
};
const set = Object.fromEntries(
  JSON.parse(fs.readFileSync(path.join(here, "utterances.json"), "utf8")).map(
    (u) => [u.id, u],
  ),
);
const files = fs
  .readdirSync(path.join(here, "audio"))
  .filter((f) => /^\d+_(quiet|noisy)\./.test(f));
const engines = [];
if (process.env.GROQ_API_KEY)
  for (const m of ["whisper-large-v3", "whisper-large-v3-turbo"])
    engines.push({
      name: "groq " + m,
      env: { STT_PROVIDER: "groq", GROQ_STT_MODEL: m },
    });
if (process.env.SARVAM_API_KEY)
  engines.push({ name: "sarvam saaras", env: { STT_PROVIDER: "sarvam" } });
if (!engines.length || !files.length) {
  console.log(
    "Need GROQ_API_KEY (free) and recordings in eval/audio/ (e.g. 01_quiet.m4a)",
  );
  process.exit(1);
}
const mime = (f) =>
  ({
    m4a: "audio/mp4",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    webm: "audio/webm",
    ogg: "audio/ogg",
  })[f.split(".").pop()] || "audio/webm";
const terms = [
  "wiring",
  "pipe",
  "labour",
  "material",
  "GST",
  "baaki",
  "fitting",
  "repair",
  "silai",
  "Ramesh",
  "Sharma",
  "Verma",
  "Patil",
  "Joshi",
  "Sunita",
];
for (const e of engines) {
  Object.assign(process.env, e.env);
  const tally = {};
  console.log("\n=== engine:", e.name);
  for (const f of files) {
    const id = +f.split("_")[0],
      cond = f.includes("noisy") ? "noisy" : "quiet",
      u = set[id];
    if (!u) continue;
    try {
      const { transcript } = await transcribe(
        fs.readFileSync(path.join(here, "audio", f)),
        mime(f),
        { lang: u.lang, keyterms: terms },
      );
      const got = parse(transcript),
        ok = Object.keys(u.expect).every((k) => got[k] === u.expect[k]);
      const key = cond + (u.stress ? " (stress)" : "");
      tally[key] = tally[key] || [0, 0];
      tally[key][1]++;
      if (ok) tally[key][0]++;
      if (!ok)
        console.log(
          `✗ #${id} ${cond}: heard "${transcript}" → total ${got.total}, name ${got.name}, paid ${got.paid}`,
        );
    } catch (err) {
      console.log(`! #${id} ${cond}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 3200)); // stay under the free limit of 20 requests/minute
  }
  for (const [k, [a, b]] of Object.entries(tally))
    console.log(
      `${k}: ${a}/${b} fully correct (${Math.round((100 * a) / b)}%)`,
    );
}
