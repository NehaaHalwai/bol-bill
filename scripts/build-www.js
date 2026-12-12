// Copies the web app into www/ for Capacitor.
const fs = require("fs");
fs.rmSync("www", { recursive: true, force: true });
fs.mkdirSync("www");
for (const f of ["index.html", "manifest.json", "src", "fonts", "icons"])
  fs.cpSync(f, "www/" + f, { recursive: true });
const url = (process.env.API_URL || "").replace(/\/$/, "");
if (url) {
  const f = "www/src/config.js";
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replaceAll("__API_URL__", url));
}
console.log("www/ ready, API:", url || "(not set)");
