// Copies the web app into www/ for Capacitor.
const fs = require("fs");
fs.rmSync("www", { recursive: true, force: true });
fs.mkdirSync("www");
for (const f of ["index.html", "download.html", "manifest.json", "src", "fonts", "icons"])
  fs.cpSync(f, "www/" + f, { recursive: true });
fs.mkdirSync("www/src/vendor", { recursive: true });
fs.copyFileSync(
  require.resolve("@capacitor-community/speech-recognition/dist/plugin.js"),
  "www/src/vendor/speech-recognition.js",
);
const url = (process.env.API_URL || "").replace(/\/$/, "");
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  console.error("\n!!! WARNING: CLOUD LOGIN IS OFF. Build requires both SUPABASE_URL and SUPABASE_ANON_KEY environment variables. Guest data will remain local. !!!\n");
}
const configPath = "www/src/config.js";
let config = fs.readFileSync(configPath, "utf8");
for (const [key, value] of Object.entries({
  API_URL: url,
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
  APK_URL: process.env.APK_URL || "",
})) {
  config = config.replaceAll(`"__${key}__"`, JSON.stringify(value));
}
fs.writeFileSync(configPath, config);
console.log("www/ ready, API:", url || "(not set)");
