const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const store = {};
const root = { innerHTML: "" };
const nodes = {};
const opened = [];
const c = vm.createContext({
  console, Date, Math, JSON, URL, Blob, setTimeout, clearTimeout,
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
for (const f of ["numbers", "deva", "parser", "config", "cloud-config", "cloud", "khata", "voice", "diag", "stats", "upi", "app"]) load(f);
vm.runInContext("say = (m) => { window.spoken = m }", c);
const run = (code) => vm.runInContext(code, c);

run("go('home')");
assert.match(root.innerHTML, /Aaj ka hisaab/);
assert.match(root.innerHTML, /Aaj mila/);
assert.match(root.innerHTML, /Aaj bill/);
assert.match(root.innerHTML, /Is hafte/);
assert.match(root.innerHTML, /Is mahine/);
assert.match(root.innerHTML, /Total baaki/);
assert.match(root.innerHTML, /Kiske baaki hai/);
assert.match(root.innerHTML, /Ramesh/);
assert.match(root.innerHTML, /Paisa mila/);
assert.match(root.innerHTML, /Yaad dilao/);
assert.match(root.innerHTML, /mic-coach/);

for (const screen of ["home", "khata", "kamai", "cust", "bill", "confirm"]) {
  if (screen === "cust") run("go('cust',{name:'Ramesh'})");
  else if (screen === "bill") run("go('bill',{b:D.bills[0]})");
  else if (screen === "confirm") run("go('confirm',{p:{name:'Ramesh',items:[],gst:0,total:0,paid:0}})");
  else run(`go('${screen}')`);
  assert.match(root.innerHTML, /mic-nav/, `${screen} always keeps the central mic button`);
  assert.equal((root.innerHTML.match(/class="mic-nav/g) || []).length, 1);
}
assert.match(root.innerHTML, /Bolo: Ramesh ka fan repair, labour 2000, material 1500/);

run("handle('aaj kitna kamaya')");
assert.match(c.window.spoken, /Aaj .*rupaye/);
run("handle('is mahine kitna kamaya aur kitna baaki')");
assert.match(c.window.spoken, /Is mahine .*baaki/);
run("handle('kiske kitne baaki')");
assert.match(c.window.spoken, /Ramesh.*Asha|Asha.*Ramesh/);

run("go('bill',{b:D.bills[0]})");
assert.match(root.innerHTML, /upi-qr/);
assert.match(root.innerHTML, /upi:\/\/pay/);
assert.match(run("bmsg(D.bills[0])"), /upi:\/\/pay/);
run("remind('Ramesh')");
assert(decodeURIComponent(opened.at(-1)).includes("upi://pay?"));

run("go('auth',{mode:'up'})");
assert.match(root.innerHTML, /signupStep/);
assert.match(root.innerHTML, /showPassword/);
assert.match(root.innerHTML, /a_email/);
run("signupNext()");
assert.match(root.innerHTML, /a_shop/);
assert.match(root.innerHTML, /a_upi/);
assert.match(root.innerHTML, /a_qr/);

run("go('home'); dismissMicCoach()");
assert.equal(store.bb_mic_coach, "1");
assert.doesNotMatch(root.innerHTML, /mic-coach/);
run("go('home')");
assert.doesNotMatch(root.innerHTML, /mic-coach/);

for (const name of ["electrician", "plumber", "tailor", "carpenter", "mechanic", "whatsapp", "check", "rupee"]) {
  assert.match(run(`tradeIcon('${name}')`), /<svg/);
}
assert.match(run("emptyIllustration('ledger')"), /<svg/);
console.log("PASS dashboard, mic dock, voice answers, UPI views, onboarding, icons and empty states");
