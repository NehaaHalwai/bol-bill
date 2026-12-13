const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const store = {};
const root = { innerHTML: "" };
const nodes = {};
const opened = [];
const c = vm.createContext({
  console, Date, Math, JSON, URL, URLSearchParams, Blob, setTimeout, clearTimeout,
  navigator: { onLine: true, share: null, clipboard: { writeText: async () => {} } },
  localStorage: store,
  document: { getElementById: (id) => id === "app" ? root : nodes[id] || null, createElement: () => ({ click() {} }) },
  window: { BB_SB: {}, open: (url) => opened.push(url) },
  location: { reload() {} }, scrollTo() {}, confirm: () => true, prompt: () => null, alert() {}, addEventListener() {},
});
function load(name, source = fs.readFileSync(__dirname + "/../src/" + name + ".js", "utf8")) {
  vm.runInContext(source, c, { filename: name });
}
store.bolbill2 = JSON.stringify({ lang: "hg", shop: "Kale & Sons", owner: "Neha", trade: "Electrician", upi: "neha@upi", bills: [
  { no: 1, name: "Ramesh", phone: "919876543210", job: "Fan repair", items: [{ n: "Fan", a: 2000 }], total: 2000, paid: 500, pays: [{ a: 500, ts: Date.now() }], ts: Date.now(), date: "today" },
  { no: 2, name: "Asha", job: "Wiring", total: 1000, paid: 0, pays: [], ts: Date.now(), date: "today" },
] });
for (const f of ["numbers", "deva", "parser", "config", "cloud-config", "cloud", "khata", "voice", "diag", "stats", "stock", "advice", "i18n", "upi"]) load(f);
load("qrcode", fs.readFileSync(__dirname + "/../src/vendor/qrcode.js", "utf8"));
load("app");
vm.runInContext("say = (m) => { window.spoken = m }", c);
const run = (code) => vm.runInContext(code, c);

run("go('home')");
assert.equal(run("S.micCoach"), true, "first run shows a mic coach mark");
assert.match(root.innerHTML, /Mera Hisaab/);
assert.match(root.innerHTML, /Kamaya/);
assert.match(root.innerHTML, /Baaki/);
assert.match(root.innerHTML, /Kiske baaki hai/);
assert.match(root.innerHTML, /Ramesh/);
assert.match(root.innerHTML, /Paisa mila/);
assert.match(root.innerHTML, /WhatsApp reminder/);
assert.match(root.innerHTML, /mic-coach/);

for (const screen of ["home", "khata", "kamai", "account", "cust", "bill", "confirm"]) {
  if (screen === "cust") run("go('cust',{name:'Ramesh'})");
  else if (screen === "bill") run("go('bill',{b:D.bills[0]})");
  else if (screen === "confirm") run("go('confirm',{p:{name:'Ramesh',items:[],gst:0,total:0,paid:0}})");
  else run(`go('${screen}')`);
  assert.match(root.innerHTML, /mic-nav/, `${screen} always keeps the central mic button`);
  assert.equal((root.innerHTML.match(/class="mic-nav/g) || []).length, 1);
  assert.match(root.innerHTML, /class="nav-item account-tab/);
  assert.doesNotMatch(root.innerHTML, /class=mic-example/);
  assert.doesNotMatch(root.innerHTML, /Tap karke bolo/);
  if (screen === "account") {
    assert.match(root.innerHTML, /upi_id/);
    assert.match(root.innerHTML, /upi_image/);
  }
}
run("go('home')");
assert.match(root.innerHTML, /Bolo: Ramesh ka fan repair, labour 2000, material 1500/);
assert.match(root.innerHTML, /period-selector/);
assert.match(root.innerHTML, /Mera Hisaab/);
assert.match(root.innerHTML, /period-chart/);
assert.match(root.innerHTML, /onclick="speakPeriod\(\)"/);
assert.match(root.innerHTML, /app-example/);
run("go('inventory')");
assert.match(root.innerHTML, /best-sellers-chart/);
assert.match(root.innerHTML, /stock-left-chart/);
assert.match(root.innerHTML, /sales-profit-chart/);
assert.match(root.innerHTML, /<svg/);
run("openAdvice()");
assert.match(root.innerHTML, /Salah/);
assert.match(root.innerHTML, /Pucho/);
run("sayAdvice()");
assert.match(c.window.spoken, /Abhi koi khaas baat/);
assert.match(fs.readFileSync(__dirname + "/../index.html", "utf8"), /max-width:480px/);
assert.match(fs.readFileSync(__dirname + "/../index.html", "utf8"), /grid-template-columns:repeat\(5/);
assert.match(fs.readFileSync(__dirname + "/../index.html", "utf8"), /calc\(.*24px.*safe-area-inset-bottom/s);

run("handle('aaj kitna kamaya')");
assert.match(c.window.spoken, /Aaj .*mile/);
run("handle('is mahine kitna kamaya aur kitna baaki')");
assert.match(c.window.spoken, /Is mahine .*baaki/);
run("handle('kiske kitne baaki')");
assert.match(c.window.spoken, /Ramesh.*Asha|Asha.*Ramesh/);
run("setPeriod('week'); speakPeriod()");
assert.match(c.window.spoken, /Is hafte/);

run("go('bill',{b:D.bills[0]})");
assert.match(root.innerHTML, /upi-qr/);
assert.match(root.innerHTML, /upi:\/\/pay/);
assert.match(run("bmsg(D.bills[0])"), /upi:\/\/pay/);
run("remind('Ramesh')");
assert.match(root.innerHTML, /upi-qr/);
run("sendReminder('Ramesh')");
assert(decodeURIComponent(opened.at(-1)).includes("upi://pay?"));

run("go('auth',{mode:'up'})");
assert.match(root.innerHTML, /signupStep/);
assert.match(root.innerHTML, /togglePassword/);
assert.match(root.innerHTML, /a_email/);
nodes.a_name = { value: "Neha" };
nodes.a_email = { value: "neha@example.test" };
nodes.a_pw = { value: "password123" };
run("togglePassword()");
assert.match(root.innerHTML, /type=text value="password123"/);
run("togglePassword()");
assert.match(root.innerHTML, /type=password value="password123"/);
run("signupNext()");
assert.match(root.innerHTML, /a_shop/);
assert.match(root.innerHTML, /a_upi/);
assert.match(root.innerHTML, /a_qr/);

run("go('home'); dismissMicCoach()");
assert.equal(store.bb_mic_coach, "1");
assert.doesNotMatch(root.innerHTML, /mic-coach/);
run("go('home')");
assert.doesNotMatch(root.innerHTML, /mic-coach/);
run("setLang('mr')");
assert.match(root.innerHTML, /माझा हिशोब/);
assert.match(root.innerHTML, /आज/);
run("handle('आज किती कमावले')");
assert.match(c.window.spoken, /आज/);
run("handle('आज कितना कमाया')");
assert.match(c.window.spoken, /आज/);
run("handle('kitne baaki hain')");
assert.match(c.window.spoken, /बाकी/);

for (const name of ["electrician", "plumber", "tailor", "carpenter", "mechanic"]) {
  assert.match(run(`tradeIcon('${name}')`), /<svg/);
}
for (const icon of ["whatsapp", "check", "rupee"]) assert.match(run(`ic.${icon}`), /<svg/);
assert.match(run("emptyIllustration('ledger')"), /<svg/);
assert.match(run("vAuth()"), /trade-hero/);
assert.match(run("tradeHero()"), /electrician/);
assert.match(run("tradeHero()"), /mechanic/);
assert.match(fs.readFileSync(__dirname + "/../sw.js", "utf8"), /src\/stats\.js/);
assert.match(fs.readFileSync(__dirname + "/../sw.js", "utf8"), /src\/upi\.js/);
assert.match(fs.readFileSync(__dirname + "/../sw.js", "utf8"), /src\/vendor\/qrcode\.js/);
const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
assert.match(html, /\.auth-form \.inp[^}]*font:500 16px/);
assert.match(html, /prefers-reduced-motion/);
assert.match(html, /@keyframes confetti/);
console.log("PASS dashboard, mic dock, voice answers, UPI views, onboarding, icons and empty states");
