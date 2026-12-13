const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const store = {};
let opened = "";
const root = { innerHTML: "" };
const context = vm.createContext({
  console,
  Date,
  Math,
  JSON,
  URL,
  URLSearchParams,
  Blob,
  setTimeout,
  clearTimeout,
  navigator: { onLine: true, share: null, clipboard: { writeText: async () => {} } },
  localStorage: store,
  document: { getElementById: (id) => id === "app" ? root : null, createElement: () => ({ click() {} }) },
  window: { BB_SB: {}, open: (url) => { opened = url; } },
  location: { reload() {} },
  scrollTo() {},
  confirm: () => true,
  prompt: () => null,
  alert() {},
  addEventListener() {},
});

function load() {
  for (const file of ["numbers", "deva", "parser", "khata", "cloud", "stats", "i18n", "upi", "diag", "qrcode", "app"]) {
    const path = file === "qrcode" ? "/../src/vendor/qrcode.js" : "/../src/" + file + ".js";
    vm.runInContext(fs.readFileSync(__dirname + path, "utf8"), context, { filename: file });
  }
  vm.runInContext("say = () => {}", context);
}
function run(code) { return vm.runInContext(code, context); }
function fixture() {
  store.bolbill2 = JSON.stringify({ lang: "en", shop: "Kale Repairs", owner: "Neha", upi: "neha@upi", bills: [
    { no: 1, name: "Ramesh", phone: "919876543210", job: "Fan repair", items: [{ n: "Fan", a: 1000 }], gst: 0, total: 1000, paid: 200, pays: [{ a: 100, ts: 100 }, { a: 100, ts: 200 }], ts: 100, date: "1/1/2026" },
    { no: 2, name: "Ramesh", phone: "919876543210", job: "Wiring", items: [{ n: "Wire", a: 500 }], gst: 0, total: 500, paid: 0, pays: [], ts: 200, date: "2/1/2026" },
  ] });
}

fixture();
load();

assert.equal(run("pend('Ramesh')"), 1300, "customer pending totals all bills");
run("go('khata'); go('cust',{name:'Ramesh'})");
assert.match(root.innerHTML, /Kale Repairs|Ramesh/);
assert.match(root.innerHTML, /Fan repair|Wiring/);
assert.match(root.innerHTML, /Phone|number|tel/i, "customer profile has editable phone number");
assert.match(root.innerHTML, /Billed|Total billed/i);
assert.match(root.innerHTML, /Received|Mila/i);
assert.match(root.innerHTML, /Payment|Paisa|100/);

run("setCustomerPhone('Ramesh','9876501234')");
assert.equal(run("D.bills.filter(b=>b.name==='Ramesh').every(b=>b.phone==='919876501234')"), true, "profile phone updates every bill");
assert.equal(run("K.clean({shop:'x',bills:[],qrImage:'javascript:alert(1)'}).qrImage"), "", "unsafe uploaded QR URL is discarded from storage");
assert.equal(run("K.clean({shop:'x',bills:[],qrImage:'data:image/png;base64,aGVsbG8='}).qrImage"), "data:image/png;base64,aGVsbG8=");

run("delBill(2)");
assert.equal(run("D.bills.length"), 2, "cancel keeps bill record");
assert.equal(run("D.bills.find(b=>b.no===2).cancelled"), true);
assert.equal(run("pend('Ramesh')"), 800, "cancelled amount excluded from pending");
run("go('kamai')");
assert.doesNotMatch(root.innerHTML, /₹500/);
run("go('cust',{name:'Ramesh'})");
assert.match(root.innerHTML, /Cancelled/);
assert.doesNotMatch(root.innerHTML.slice(root.innerHTML.indexOf("<b>Wiring</b>"), root.innerHTML.indexOf("<b>Fan repair</b>")), /Paisa mila|Badlo|Cancel bill/);

run("editBillNo(1)");
run("S.p.name='Ramesh'; S.p.items[0].a=1200; S.p.gst=18; S.p.total=1416; S.p.paid=300; fin()");
assert.equal(run("D.bills[0].pays.reduce((s,p)=>s+p.a,0)"), 300, "editing received amount reconciles history without duplicate payment");
assert.equal(run("D.bills[0].total"), 1416);
run("editBillNo(1); S.p.paid=0; fin()");
assert.equal(run("D.bills[0].pays.reduce((s,p)=>s+p.a,0)"), 0, "reducing received amount reconciles payment history");

run("S.b={no:3,date:'3/1/2026',name:'Ramesh',job:'Pipe',total:200,paid:0,phone:'',items:[]}; bmsg(S.b)");
assert.equal(run("bmsg(S.b).includes('Kale Repairs') && bmsg(S.b).includes('Neha') && bmsg(S.b).includes('neha@upi')"), true, "bill message includes shop, owner and UPI");
run("remind('Ramesh')");
assert.match(root.innerHTML, /upi-qr/);
run("sendReminder('Ramesh')");
assert.equal(decodeURIComponent(opened).includes("neha@upi"), true, "reminder includes UPI");

context.navigator.onLine = false;
run("go('home')");
assert.match(root.innerHTML, /Offline/i);
assert.match(root.innerHTML, /retry/i);

run("handle('Ramesh ne 500 diye')");
assert.match(root.innerHTML, /Ramesh/);
assert.match(root.innerHTML, /500/);
assert.match(root.innerHTML, /pending|baaki/i);
assert.equal(run("D.bills[0].paid"), 0, "voice payment waits for confirmation");
run("confirmVoicePayment() ");
assert.equal(run("D.bills[0].paid"), 500);
console.log("PASS app profile, cancellation, editing, sharing, offline and voice-payment regressions");
