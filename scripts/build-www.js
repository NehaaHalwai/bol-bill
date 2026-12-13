// Copies the web app into www/ for Capacitor.
const fs = require("fs");
fs.rmSync("www", { recursive: true, force: true });
fs.mkdirSync("www");
for (const f of ["index.html", "download.html", "manifest.json", "src", "fonts", "icons"])
  fs.cpSync(f, "www/" + f, { recursive: true });
const url = (process.env.API_URL || "").replace(/\/$/, "");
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
