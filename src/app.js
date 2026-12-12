let D = K.load() || K.seed(),
  S = { scr: Cloud.on && !Cloud.uid() && !localStorage.bb_guest ? "auth" : D.lang ? "home" : "lang", msg: "" },
  fails = 0,
  prev = "";
const root = document.getElementById("app");
const PH = [
  "Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi",
  "Ramesh ko wiring ke paanch hazaar aur pipe ke do hazaar ka bill bana do",
  "Sunita ji ka blouse silai 600 aur astar 250, 400 mile",
  "Patil ji ka nal ka kaam teen hazaar paanch sau mil gaya",
];
const SHOPS = [
  "Meri Dukaan",
  "Patil Electricals",
  "Shinde Plumbing",
  "Jadhav Tailors",
  "Kale Carpentry",
  "Pawar Mechanics",
];
const LN = { hi: "हिंदी", mr: "मराठी", hg: "Hinglish", en: "English" };
const AVC = ["#7A1F2B", "#2F6B4A", "#9A6B00", "#3B4A6B", "#6B3E75"];
const ERR = {
  "no-speech": "Kuch sunai nahi diya. Mic ke paas bolo.",
  network: "Internet chahiye. Chrome ki voice service online chalti hai.",
  "audio-capture": "Mic nahi mila. Mic check karo.",
  "not-allowed": "Mic ki permission do (address bar ke lock icon se).",
  nosupport:
    "Is browser me voice nahi. Chrome use karo ya neeche phrase dabao.",
  busy: "Mic abhi busy hai. Dobara dabao.",
};
const P = (d) =>
  `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const ic = {
  mic: P(
    "M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z",
  ),
  home: P("M3 11l9-8 9 8v10h-6v-6H9v6H3z"),
  book: P("M4 4h14a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V4zm4 4v2h8V8H8z"),
  chart: P("M4 20V10h4v10H4zm6 0V4h4v16h-4zm6 0v-7h4v7h-4z"),
  send: P("M2 21l21-9L2 3v7l15 2-15 2z"),
  dl: P("M11 3h2v9l3-3 1.4 1.4L12 16l-5.4-5.6L8 9l3 3V3zM5 19h14v2H5z"),
};
const rs = (n) => "₹" + Number(n).toLocaleString("en-IN");
const jsArg = (v) => esc(JSON.stringify(String(v == null ? "" : v)));
const names = () => [...new Set(D.bills.map((b) => b.name))];
const pend = (n) =>
  D.bills
    .filter((b) => !b.cancelled && (!n || b.name == n))
    .reduce((s, b) => s + b.total - b.paid, 0);
const save = () => K.save(D);
// Every payment is stored with its own date, so "this week / this month" is exact.
const addPay = (b, a) => {
  if (a > 0) { (b.pays = b.pays || []).push({ a, ts: Date.now() }); b.paid += a; }
};
const recv = (from, n) =>
  D.bills.filter((b) => !b.cancelled && (!n || b.name == n)).reduce((s, b) =>
    s + (b.pays || (b.paid ? [{ a: b.paid, ts: b.ts }] : [])).filter((p) => p.ts >= from).reduce((t, p) => t + p.a, 0), 0);
const WEEK = () => Date.now() - 6048e5, MONTH = () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
const owers = () => names().filter((n) => pend(n) > 0).sort((a, b) => pend(b) - pend(a));
function sendWA(b) {
  location.href = `https://wa.me/${b.phone || ""}?text=${encodeURIComponent(bmsg(b))}`;
}
const av = (n) =>
  `<i class=av style="background:${AVC[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % 5]}">${esc(n[0] || "")}</i>`;
const pill = (b) =>
  b.cancelled ? `<em class="pill r">Cancelled</em>` : b.paid >= b.total
    ? `<em class="pill g">Paid</em>`
    : `<em class="pill r">Baaki ${rs(b.total - b.paid)}</em>`;
const li = (b) =>
  `<div class=li>${av(b.name)}<div class=gr><b>${esc(b.name)}</b><small>${esc(b.job)} · ${esc(b.date)}</small></div><div class=am><b>${rs(b.total)}</b>${pill(b)}</div></div>`;
const kv = (l, v, c) =>
  `<div class=kv><span>${esc(l)}</span><b class="${esc(c || "")}">${esc(v)}</b></div>`;
const head = (t, s) =>
  `<header class=top><div><small>${esc(s || "")}</small><h1>${esc(t)}</h1></div></header>`;
function go(scr, x) {
  S = Object.assign({ scr, msg: "" }, x);
  draw();
}
function setLang(l) {
  D.lang = l;
  save();
  go("home");
}
function nav() {
  const a = (k) =>
    (k == "home" && ["home", "confirm", "bill", "quick"].includes(S.scr)) ||
    S.scr == k ||
    (k == "khata" && S.scr == "cust")
      ? "on"
      : "";
  return `<nav class=nav><div class=logo><i>बि</i>Bol-Bill</div><div class=tabs>${[
    ["home", "Home", ic.home],
    ["khata", "Khata", ic.book],
    ["kamai", "Kamai", ic.chart],
  ]
    .map(
      (x) =>
        `<button class="${a(x[0])}" onclick="go('${x[0]}')">${x[2]}<span>${x[1]}</span></button>`,
    )
    .join("")}</div></nav>`;
}
const TRADES = ["Electrician", "Plumber", "Tailor", "Carpenter", "Mechanic", "Painter", "Other"];
function vAuth() {
  const up = S.mode == "up",
    f = (id, ph, t) => `<input id=${id} class=inp type=${t || "text"} placeholder="${ph}" autocomplete=off style="margin-bottom:8px">`,
    sel = (id, o) => `<select id=${id} class=inp style="margin-bottom:8px">${o}</select>`;
  return `<div class=welcome><div class="logo big"><i>बि</i>Bol-Bill</div><h1>${up ? "Naya account banao" : "Login karo"}</h1>
  ${up ? f("a_name", "Aapka naam") + f("a_shop", "Dukaan / kaam ka naam") + sel("a_trade", TRADES.map((t) => `<option>${t}</option>`).join("")) + f("a_phone", "Mobile number", "tel") + f("a_upi", "UPI ID (optional)") : ""}
  ${f("a_email", "Email", "email")}${f("a_pw", "Password (kam se kam 8 akshar)", "password")}
  ${up ? sel("a_lang", ["hg", "hi", "mr", "en"].map((l) => `<option value=${l}>${LN[l]}</option>`).join("")) : ""}
  <p id=a_msg class=mut style="color:#b3342a;min-height:20px">${esc(S.msg || "")}</p>
  <button class="btn grn" onclick="authGo()">${up ? "Account banao" : "Login"}</button>
  <button class="btn ghost" onclick="go('auth',{mode:'${up ? "in" : "up"}'})">${up ? "Pehle se account hai? Login" : "Naya account banao"}</button>
  <button class="btn ghost" onclick="guest()">Bina account ke dekho</button></div>`;
}
async function authGo() {
  const v = (i) => ((document.getElementById(i) || {}).value || "").trim(),
    m = (t) => (document.getElementById("a_msg").textContent = t),
    up = S.mode == "up", email = v("a_email"), pw = (document.getElementById("a_pw") || {}).value || "";
  if (!/^\S+@\S+\.\S+$/.test(email)) return m("Sahi email daalo.");
  if (pw.length < 8) return m("Password kam se kam 8 akshar ka rakho.");
  if (up && !v("a_name")) return m("Apna naam likho.");
  m("Ruko...");
  try {
    if (up) {
      await Cloud.signUp(email, pw);
      const p = { owner_name: v("a_name"), shop_name: v("a_shop") || v("a_name"), trade: v("a_trade"), phone: v("a_phone"), upi: v("a_upi"), lang: v("a_lang") };
      await Cloud.saveProfile(p);
      localStorage["bolbill2:" + Cloud.uid()] = JSON.stringify({ lang: p.lang, shop: p.shop_name, owner: p.owner_name, trade: p.trade, phone: p.phone, upi: p.upi, bills: [] });
    } else {
      await Cloud.signIn(email, pw);
      const k = "bolbill2:" + Cloud.uid(), cloud = await Cloud.pull();
      if (cloud) localStorage[k] = JSON.stringify(cloud);
      else if (!localStorage[k]) {
        const p = (await Cloud.getProfile()) || {};
        localStorage[k] = JSON.stringify({ lang: p.lang || "hg", shop: p.shop_name || "Meri Dukaan", owner: p.owner_name, trade: p.trade, phone: p.phone, upi: p.upi, bills: [] });
      }
    }
    localStorage.removeItem("bb_guest");
    location.reload();
  } catch (e) {
    Cloud.signOut();
    m(/fetch|network/i.test(e.message) ? "Internet nahi hai. Check karke dobara try karo." : e.message);
  }
}
function guest() {
  localStorage.bb_guest = 1;
  go(D.lang ? "home" : "lang");
}
function logout() {
  Cloud.signOut();
  localStorage.removeItem("bb_guest");
  location.reload();
}
function draw() {
  const f = {
    lang: vLang,
    auth: vAuth,
    home: vHome,
    confirm: vConfirm,
    bill: vBill,
    khata: vKhata,
    kamai: vKamai,
    cust: vCust,
    "payment-confirm": vPaymentConfirm,
    quick: vQuick,
    diag: vDiag,
  }[S.scr];
  const offline = typeof navigator !== "undefined" && navigator.onLine === false ? `<section class="card warn" role=status>Offline. Cloud backup will retry when you're online.</section>` : "";
  root.innerHTML = S.scr == "lang" || S.scr == "auth" ? f() : nav() + offline + `<main>${f()}</main>`;
  if (prev != S.scr) {
    scrollTo(0, 0);
    prev = S.scr;
  }
}
function vLang() {
  return `<div class=welcome><div class=logo big><i>बि</i>Bol-Bill</div><h1>Bolo. Bill ban gaya.</h1><p class=mut>Apni bhasha chuno</p>${["hi", "mr", "hg", "en"].map((l) => `<button class="lang" onclick="setLang('${l}')">${LN[l]}<span>›</span></button>`).join("")}</div>`;
}
const numFrom = (v) => {
  const x = normNums(deva(String(v).toLowerCase()).replace(/[,₹]/g, "")),
    m = x.match(/\d+(\.\d+)?/);
  return m ? +m[0] : 0;
};
let sayT;
function flowCard() {
  const v = esc(S.say || "");
  return `<section class=card><h3>Wispr Flow se bolo</h3><textarea id=say class=inp rows=3 placeholder="Is box me click karo, Wispr Flow dabao aur bolo: Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi" oninput="sayIn(this.value)" onkeydown="sayKey(event)">${v}</textarea><button class=btn onclick="sayGo()">Bill banao</button><small class=mut>Wispr Flow ho to wahi use karo, woh sabse sahi sunta hai. Bina Flow ke neeche mic dabao.</small></section>`;
}
function sayIn(v) {
  S.say = v;
  clearTimeout(sayT);
  if (v.length >= 8 && /\d|hazaar|hajar|sau/i.test(v))
    sayT = setTimeout(sayGo, 2200);
}
function sayKey(e) {
  if (e.key == "Enter" && !e.shiftKey) {
    e.preventDefault();
    sayGo();
  }
}
function sayGo() {
  clearTimeout(sayT);
  const v = (S.say || "").trim();
  if (v.length > 3) {
    S.say = "";
    handle(v);
  }
}
function custRows() {
  const cs = names()
    .map((n) => ({
      n,
      q: pend(n),
      t: Math.max(...D.bills.filter((b) => b.name == n).map((b) => b.ts)),
    }))
    .sort((a, b) => b.q - a.q || b.t - a.t);
  const f = S.f || "all",
    qq = (S.q || "").toLowerCase();
  const list = cs.filter(
    (c) =>
      (f == "due" ? c.q > 0 : f == "clear" ? c.q == 0 : true) &&
      c.n.toLowerCase().includes(qq),
  );
  if (!cs.length)
    return `<div class=empty><p>Abhi koi bill nahi hai</p><small>Neeche Bolo dabao aur pehla bill banao.</small></div>`;
  if (!list.length)
    return `<div class=empty><small>Koi grahak nahi mila</small></div>`;
  return list
    .map(
      (c) =>
        `<div class="li tap" onclick="go('cust',{name:${jsArg(c.n)}})">${av(c.n)}<div class=gr><b>${esc(c.n)}</b><small>${D.bills.filter((b) => b.name == c.n).length} bill</small></div><div class=am><b class="${c.q ? "r" : "g"}">${c.q ? rs(c.q) : "Clear"}</b></div></div>`,
    )
    .join("");
}
function vHome() {
  const n = names().filter((x) => pend(x) > 0).length,
    first = names()[0];
  window.CH = PH.slice(0, 3).concat(
    first ? [`${first} ka kitna baaki hai`, "Is hafte kitna kamaya"] : [],
  );
  const ft = [
    ["all", "Sab"],
    ["due", "Baaki"],
    ["clear", "Clear"],
  ]
    .map(
      (x) =>
        `<button class="${(S.f || "all") == x[0] ? "on" : ""}" onclick="S.f='${x[0]}';draw()">${x[1]}</button>`,
    )
    .join("");
  const sheet = S.sheet
    ? `<div class=scrim onclick="closeSheet()"></div><section class=sheet><div class=grab></div>${flowCard()}<div class=or><span>ya</span></div>
  <button class="mic ${S.live ? "on" : ""}" onclick="mic()" aria-label="Bolo">${ic.mic}</button><p class=lbl>${S.live ? "Sun raha hoon… poora bolo" : "Mic dabao aur bolo"}</p><div class=meter><i id=lvl></i></div>
  <p id=noise class=noise hidden>Shor zyada hai. Mic ke paas bolo, Wispr Flow box ya "Bina bole bill" use karo.</p><p class=st>${esc(S.msg || "")}</p>
  <div class=chips>${CH.map((p, i) => `<button class=chip onclick="handle(CH[${i}])">${esc(p)}</button>`).join("")}</div>
  <button class="btn out" onclick="go('quick')">Bina bole bill banao</button><button class="btn ghost" onclick="closeSheet()">Band karo</button></section>`
    : "";
  return `<div class=narrow style="max-width:600px"><header class=top><div><small>Namaste</small><h1>${esc(D.shop)}</h1></div><button class=pillb onclick="D.lang=null;go('lang')">${LN[D.lang]}</button></header>
  <section class=hero><small>Total baaki</small><div class=amt>${rs(pend())}</div><small>${n ? n + " grahak se" : "Abhi koi udhaar nahi"}</small></section>
  <input class=srch placeholder="Grahak dhundo" value="${esc(S.q || "")}" oninput="S.q=this.value;document.getElementById('cl').innerHTML=custRows()"><div class=ftabs>${ft}</div>
  <section class=card id=cl style="padding:4px 14px">${custRows()}</section>
  <details class=card><summary>Mera account</summary><p class=mut>${Cloud.uid() ? esc(Cloud.email()) + (D.trade ? " · " + esc(D.trade) : "") : "Guest mode: data sirf is phone par hai"}</p>${Cloud.uid() ? `<p class=mut>Cloud backup: ${{ ok: "ho gaya ✓", offline: "internet aate hi hoga" }[Cloud.state] || "chalu hai"}</p>` : ""}<button class="btn out sm" onclick="logout()">${Cloud.uid() ? "Logout" : "Login / Sign up"}</button></details><details class=card><summary>Dukaan ka naam badlo</summary><div class=chips>${SHOPS.map((s) => `<button class="chip ${s == D.shop ? "sel" : ""}" onclick="D.shop='${s}';save();draw()">${s}</button>`).join("")}</div></details><details class=card><summary>Backup (data surakshit rakho)</summary><button class="btn out sm" onclick="backup()">Backup download karo</button><button class="btn out sm" onclick="go('diag')">Device check</button><label class="btn out sm" style="cursor:pointer">Backup restore karo<input type=file accept=".json,application/json" hidden onchange="restore(this)"></label><small class=mut>Data sirf is browser me save hota hai. Regular backup lo.</small></details></div>
  <button class=fab onclick="openSheet()">${ic.mic}<span>Bolo</span></button>${sheet}`;
}
function vPaymentConfirm() {
  const p = S.payment;
  return `${head("Payment confirmation", "Check before saving")}${`<div class=narrow><section class="card sheet"><h2>${esc(p.name)}</h2>${kv("Amount received", rs(p.amount), "g")}${kv("New pending", rs(p.pending), p.pending ? "r" : "g")}</section><button class="btn grn" onclick="confirmVoicePayment()">Confirm payment</button><button class="btn ghost" onclick="go('home')">Cancel</button></div>`}`;
}
function confirmVoicePayment() {
  const p = S.payment;
  if (!p) return go("home");
  let left = Math.min(p.amount, pend(p.name));
  for (const b of D.bills.filter((x) => x.name == p.name && !x.cancelled && x.total > x.paid).sort((a,b) => a.ts-b.ts)) {
    const amount = Math.min(left, b.total - b.paid); addPay(b, amount); left -= amount;
    if (!left) break;
  }
  save();
  S.payment = null;
  return ans(`${p.name} se ${p.amount - left} rupaye mile. Ab ${pend(p.name)} rupaye baaki hai.`);
}
if (typeof addEventListener === "function") addEventListener("online", () => draw());
if (typeof addEventListener === "function") addEventListener("offline", () => draw());
let idle,
  heard = "";
function openSheet() {
  S.sheet = 1;
  S.msg = "";
  draw();
}
function closeSheet() {
  stopMic();
  S.sheet = 0;
  S.live = 0;
  draw();
}
function micBrowser() {
  if (S.live) return stopMic();
  heard = "";
  S.live = 1;
  S.msg = "";
  draw();
  startMeter((r, fl) => {
    const l = document.getElementById("lvl"),
      z = document.getElementById("noise");
    if (l) l.style.width = Math.min(100, r * 420) + "%";
    if (z) z.hidden = !(fl > 0.035);
  });
  listen(
    D.lang,
    (t) => {
      heard = t;
      S.msg = "“" + esc(t) + "”";
      draw();
      clearTimeout(idle);
      idle = setTimeout(stopMic, 1800);
    },
    (e) => {
      clearTimeout(idle);
      stopMeter();
      S.live = 0;
      S.msg = ERR[e] || "Awaaz saaf nahi aayi, dobara bolo.";
      draw();
    },
    () => {
      clearTimeout(idle);
      stopMeter();
      if (!S.live) return;
      S.live = 0;
      heard.length < 4 ? fail(heard) : handle(heard);
    },
  );
}
function stopMic() {
  if (window.CLOUDREC) CLOUDREC.stop();
  clearTimeout(idle);
  stopListen();
  stopMeter();
}
function fail(heard) {
  fails++;
  S.say = heard || S.say || "";
  S.live = 0;
  S.scr = "home";
  S.sheet = 1;
  S.msg =
    (heard ? `Suna: “${esc(heard)}”. ` : "") +
    "Poora nahi suna. Ek saath bolo: Ramesh ji ke ghar wiring labour 3500 material 1200";
  say("Dobara bolo, poora nahi suna", D.lang);
  draw();
}
function vQuick() {
  const q = S.qk || (S.qk = { name: "", job: "Kaam", amt: "" }),
    jobs = ["Wiring", "Fitting", "Repair", "Material", "Installation"];
  return (
    head("Bina bole bill", "Shor me bhi chalega") +
    `<div class=narrow><section class=card><h3>Grahak</h3><div class=chips>${names()
      .slice(0, 8)
      .map(
        (n) =>
          `<button class="chip ${q.name == n ? "sel" : ""}" onclick="S.qk.name=${jsArg(n)};draw()">${esc(n)}</button>`,
      )
      .join("")}</div>
  <input class=inp placeholder="Ya naya naam likho" value="${esc(q.name)}" oninput="S.qk.name=clean(this.value)"></section>
  <section class=card><h3>Kaam</h3><div class=chips>${jobs.map((j) => `<button class="chip ${q.job == j ? "sel" : ""}" onclick="S.qk.job='${j}';draw()">${j}</button>`).join("")}</div></section>
  <section class=card><h3>Amount</h3><div class=amt style="color:var(--ink)">${q.amt ? rs(q.amt) : "₹0"}</div><div class=pad>${[1, 2, 3, 4, 5, 6, 7, 8, 9, "00", 0, "⌫"].map((k) => `<button onclick="padk('${k}')">${k}</button>`).join("")}</div></section>
  <button class="btn grn" onclick="quickGo()">Aage badho</button><button class="btn ghost" onclick="go('home')">Cancel</button></div>`
  );
}
function padk(k) {
  const q = S.qk;
  q.amt =
    k == "⌫" ? q.amt.slice(0, -1) : (q.amt + k).replace(/^0+/, "").slice(0, 7);
  draw();
}
function quickGo() {
  const q = S.qk,
    a = +q.amt;
  if (!q.name.trim() || !a) return;
  go("confirm", {
    p: {
      name: clean(cap(q.name.trim().toLowerCase())),
      job: q.job,
      items: [{ n: q.job, a }],
      gst: 0,
      total: a,
      paid: null,
    },
    ask: 0,
    raw: "",
  });
}
function statement(n) {
  const bs = D.bills.filter((b) => b.name == n && !b.cancelled).sort((a, b) => a.ts - b.ts);
  const t =
    `${D.shop}${D.owner ? " · " + D.owner : ""}${D.upi ? "\nUPI: " + D.upi : ""}\nHisab: ${n}\n` +
    bs
      .map(
        (b) =>
          `#${b.no} ${b.date} ${b.job}: ${rs(b.total)}${b.paid < b.total ? " (baaki " + rs(b.total - b.paid) + ")" : " ✓"}`,
      )
      .join("\n") +
    `\nKul baaki: ${rs(pend(n))}`;
  window.open(
    `https://wa.me/${(bs.find((b) => b.phone) || {}).phone || ""}?text=${encodeURIComponent(t)}`,
    "_blank",
  );
}
function ans(m) {
  S.scr = "home";
  S.msg = m;
  say(m, D.lang);
  draw();
}
function findCust(x) {
  for (const n of names()) if (x.includes(n.toLowerCase())) return n;
  for (const n of names()) {
    const f = n.split(" ")[0].toLowerCase();
    if (x.split(" ").some((w) => w.length > 3 && lev(w, f) <= 1)) return n;
  }
  return null;
}
function handle(raw) {
  const t = deva(raw),
    x = normNums(t.toLowerCase());
  const nm = findCust(x);
  fails = 0;
  if (/kitna baaki|baaki kitna/.test(x) && nm)
    return ans(`${nm} ka ${pend(nm)} rupaye baaki hai.`);
  const amt = (x.match(/\d[\d,]*/) || [""])[0].replace(/,/g, "");
  if (/mahine|month/.test(x) && /kamaya|kamai|mila|mile/.test(x))
    return ans(`Is mahine ${recv(MONTH())} rupaye mile. Total ${pend()} rupaye baaki hai.`);
  if (/hafte|kamaya/.test(x))
    return ans(`Is hafte ${recv(WEEK())} rupaye mile.`);
  if (/(kiske|kisse|kis kis|kaun).*baaki|baaki.*(kiske|kisse|kaun)/.test(x)) {
    const o = owers().slice(0, 3);
    return ans(o.length ? o.map((n) => `${n} ${pend(n)}`).join(", ") + " rupaye baaki hai." : "Kisi ka baaki nahi hai.");
  }
  if (/(bhej|bheji|send|share|whats|wats)/.test(x)) {
    const b = [...D.bills].reverse().find((y) => !y.cancelled && (!nm || y.name == nm));
    if (!b) return ans("Koi bill nahi mila.");
    say(`${b.name} ka bill WhatsApp par bhej raha hoon.`, D.lang);
    return setTimeout(() => sendWA(b), 1800);
  }
  if (nm && amt && /diye|diya|mile|mila|jama|de diy/.test(x) && !/labour|material|bill|repair|kaam/.test(x)) {
    const amount = Math.min(Number(amt), pend(nm));
    if (!amount) return ans(`${nm} ka kuch baaki nahi hai.`);
    return go("payment-confirm", { payment: { name: nm, amount, pending: pend(nm) - amount } });
  }
  if (/kitna baaki|baaki kitna/.test(x) && !nm)
    return ans(`Kul ${pend()} rupaye baaki hai.`);
  if (/yaa?d dil/.test(x) && nm) return remind(nm);
  const p = parse(t);
  if (!p.total) return fail(raw);
  if (p.name) {
    const m = findCust(p.name.toLowerCase());
    if (m) p.name = m;
  }
  p.total = tot(p);
  go("confirm", { p, ask: 0, raw });
  if (p.mismatch)
    alert(`Aapne total ${p.mismatch} bola, par items ka jod alag hai. Bill check karein.`);
  say(
    p.name
      ? `${p.name}, ${p.job}. Total ${p.total}${p.gst ? "" : ", GST nahi"}. Sahi hai?`
      : "Kiska bill hai?",
    D.lang,
  );
}
const FL = {
  name: "Naam",
  job: "Kaam",
  labour: "Labour",
  material: "Material",
};
const tot = (p) =>
  Math.round(p.items.reduce((s, i) => s + i.a, 0) * (1 + p.gst / 100));
const toItems = (p) => {
  const it = [];
  if (p.labour)
    it.push({
      n: p.job && p.job != "kaam" ? p.job + " (labour)" : "Labour",
      a: p.labour,
    });
  if (p.material) it.push({ n: "Material", a: p.material });
  return it;
};
function editor(title, fields, save, dict) {
  return (
    head(title, "Likho ya bolo") +
    `<div class=narrow><section class=card>${fields}<div class=two>${dict ? `<button class="btn out" onclick="${dict}">${ic.mic} Bolke bharo</button>` : ""}<button class="btn grn" style="${dict ? "" : "grid-column:1/3"}" onclick="${save}">Save</button></div><p class=st>${esc(S.msg)}</p></section><button class="btn ghost" onclick="S.edit=null;S.msg='';draw()">Wapas</button></div>`
  );
}
function vConfirm() {
  const p = S.p,
    big = p.total > 100000;
  if (S.edit == "name")
    return editor(
      "Naam badlo",
      `<input id=ed class=inp type=text value="${esc(p.name || "")}">`,
      "saveName()",
      "dictName()",
    );
  if (S.edit == "paid")
    return editor(
      "Kitna mila",
      `<input id=ed class=inp type=text inputmode=numeric value="${p.paid > 0 ? p.paid : ""}">`,
      "savePaid()",
      "",
    );
  if (S.edit == "item") {
    const it = S.ei >= 0 ? p.items[S.ei] : { n: "", a: "" };
    return editor(
      S.ei >= 0 ? "Item badlo" : "Naya item jodo",
      `<input id=en class=inp type=text placeholder="Item ka naam" value="${esc(it.n)}"><input id=ea class=inp type=text inputmode=numeric placeholder="Amount ₹" value="${esc(it.a)}">`,
      "saveItem()",
      "dictItem()",
    );
  }
  const items = p.items
    .map(
      (it, i) =>
        `<div class=itr><button class=kvb onclick="S.edit='item';S.ei=${i};S.msg='';draw()"><span class=nm>${esc(it.n)}</span><b>${rs(it.a)}</b><i>Badlo ›</i></button><button class=x aria-label="Hatao" onclick="delItem(${i})">✕</button></div>`,
    )
    .join("");
  const cands = p.name
    ? names().filter(
        (n) => n != p.name && lev(n.toLowerCase(), p.name.toLowerCase()) <= 2,
      )
    : names();
  const sug = cands.length
    ? `<p class=q>${p.name ? "Kya yeh grahak hai?" : "Kiska bill hai?"}</p><div class=chips>${cands.map((n) => `<button class=chip onclick="S.p.name=${jsArg(n)};draw()">${esc(n)}</button>`).join("")}</div>`
    : "";
  const act = S.ask
    ? `<p class=q>Paisa mil gaya?</p><div class=two><button class="btn grn" onclick="pay('f')">Mil gaya</button><button class="btn rd" onclick="pay('n')">Nahi mila</button></div><button class="btn out" onclick="pay('h')">Aadha mila</button>`
    : `<button class="btn grn" ${p.name && p.total ? "" : "disabled"} onclick="ok()">${S.editNo ? "Save karo" : "Haan, sahi hai"}</button>`;
  const del = S.editNo
    ? `<button class="btn out rdt" onclick="delBill()">Bill cancel karo</button>`
    : "";
  const back = S.editNo ? `go('cust',{name:${JSON.stringify(String(S.back || ""))}})` : "go('home')";
  return (
    head(
      S.editNo ? "Bill #" + S.editNo + " badlo" : "Bill pakka karo",
      "Item badlo, hatao ya naya jodo",
    ) +
    `<div class=narrow>${S.raw ? `<small class=mut>Suna: “${esc(S.raw)}”</small>` : ""}<section class="card ${big ? "warn" : ""}">
  <button class=kvb onclick="S.edit='name';S.msg='';draw()"><span>Naam</span><b>${esc(p.name || "—")}</b><i>Badlo ›</i></button>${items}
  <button class="btn out sm" onclick="S.edit='item';S.ei=-1;S.msg='';draw()">+ Item jodo</button>
   <button class=kvb onclick="S.p.gst=[0,5,12,18,28][([0,5,12,18,28].indexOf(S.p.gst)+1)%5];S.p.total=tot(S.p);draw()"><span>GST</span><b>${p.gst ? p.gst + "%" : "Nahi"}</b><i>Badlo ›</i></button>${kv("Total", rs(p.total), "tot")}
   <button class=kvb onclick="S.edit='paid';S.msg='';draw()"><span>Mila</span><b>${rs(Math.min(p.paid < 0 ? p.total : p.paid, p.total))}</b><i>Badlo ›</i></button></section>
  ${big ? "<p class=st>Bahut bada amount. Pakka?</p>" : ""}${sug}${act}${del}<button class="btn ghost" onclick="${esc(back)}">Cancel</button></div>`
  );
}
function fillWhenHeard(fn) {
  listen(
    D.lang,
    (t) => {
      fn(t);
      clearTimeout(idle);
      idle = setTimeout(stopMic, 1300);
    },
    (e) => {
      S.msg = ERR[e] || "Dobara bolo";
      draw();
    },
    () => {},
  );
}
function dictName() {
  S.msg = "Sun raha hoon…";
  draw();
  fillWhenHeard((t) => {
    const i = document.getElementById("ed");
    if (i)
      i.value = cap(
        deva(t)
          .toLowerCase()
          .replace(/\s+(ke|ka|ki)$/, ""),
      );
  });
}
function dictItem() {
  S.msg = "Bolo: pipe 500";
  draw();
  fillWhenHeard((t) => {
    const x = normNums(deva(t).toLowerCase()),
      nums = x.match(/\d+/g) || [];
    const nm = x
      .replace(/\d+/g, "")
      .replace(/\b(rupaye|rupay|rs|ka|ke|ki|ka kaam)\b/g, "")
      .trim();
    const a = document.getElementById("ea"),
      n = document.getElementById("en");
    if (n && nm) n.value = cap(nm);
    if (a && nums.length) a.value = nums[nums.length - 1];
  });
}
function saveName() {
  const v = document.getElementById("ed").value.trim();
  if (v) S.p.name = clean(cap(v.toLowerCase()));
  S.edit = null;
  draw();
}
function savePaid() {
  S.p.paid = numFrom(document.getElementById("ed").value);
  S.edit = null;
  draw();
}
function saveItem() {
  const p = S.p,
    n = clean(document.getElementById("en").value) || "Item",
    a = numFrom(document.getElementById("ea").value);
  if (S.ei >= 0) p.items[S.ei] = { n, a };
  else p.items.push({ n, a });
  p.total = tot(p);
  S.edit = null;
  draw();
}
function delItem(i) {
  S.p.items.splice(i, 1);
  S.p.total = tot(S.p);
  draw();
}
function ok() {
  if (!S.p.name || !S.p.total) return;
  if (S.p.paid === null) {
    S.ask = 1;
    draw();
    say("Paisa mil gaya?", D.lang);
  } else fin();
}
function pay(v) {
  S.p.paid = v == "f" ? -1 : v == "n" ? 0 : Math.round(S.p.total / 2);
  fin();
}
function fin() {
  const p = S.p,
    paidAmt = Math.min(p.paid < 0 ? p.total : p.paid, p.total),
    job = p.items.map((i) => i.n).join(", ") || "kaam";
  if (S.editNo) {
    const b = D.bills.find((x) => x.no == S.editNo);
    const oldPays = b.pays || (b.paid ? [{ a: b.paid, ts: b.ts }] : []);
    const oldPaid = oldPays.reduce((s, item) => s + item.a, 0);
    Object.assign(b, {
      name: p.name,
      job,
      items: p.items,
      gst: p.gst,
      total: p.total,
      paid: paidAmt,
    });
    const pays = oldPays.map((item) => ({ ...item }));
    let diff = paidAmt - oldPaid;
    if (diff < 0) {
      for (let i = pays.length - 1; i >= 0 && diff < 0; i--) {
        const reduction = Math.min(pays[i].a, -diff);
        pays[i].a -= reduction; diff += reduction;
      }
      b.pays = pays.filter((item) => item.a > 0);
    } else if (diff > 0 && pays.length) {
      pays[pays.length - 1].a += diff;
      b.pays = pays;
    } else if (diff > 0) b.pays = [{ a: diff, ts: Date.now() }];
    else b.pays = pays;
    save();
    return go("bill", { b });
  }
  const old = D.bills.find((b) => b.name == p.name);
  const b = {
    no: D.bills.reduce((m, x) => Math.max(m, x.no), 0) + 1,
    name: p.name,
    phone: old ? old.phone : "",
    job,
    items: p.items,
    gst: p.gst,
    total: p.total,
    paid: paidAmt,
    pays: paidAmt > 0 ? [{ a: paidAmt, ts: Date.now() }] : [],
    ts: Date.now(),
    date: new Date().toLocaleDateString("en-IN"),
  };
  D.bills.push(b);
  save();
  go("bill", { b });
  say("Bill taiyaar. WhatsApp pe bhejo?", D.lang);
}
const bmsg = (b) =>
  `${D.shop}${D.owner ? "\nOwner: " + D.owner : ""}${D.upi ? "\nUPI: " + D.upi : ""}\nBill #${b.no} (${b.date})\nGrahak: ${b.name}\n${b.job}: ${rs(b.total)}\nMila: ${rs(b.paid)}\n${b.paid >= b.total ? "Dhanyavad!" : "Baaki: " + rs(b.total - b.paid)}`;
function setPhone(v) {
  const d = v.replace(/\D/g, ""),
    ph = d.length == 10 ? "91" + d : d;
  D.bills.forEach((x) => {
    if (x.name == S.b.name) x.phone = ph;
  });
  S.b.phone = ph;
  save();
}
function setCustomerPhone(name, v) {
  const d = String(v).replace(/\D/g, ""), ph = d.length == 10 ? "91" + d : d;
  D.bills.forEach((b) => { if (b.name == name) b.phone = ph; });
  save(); draw();
}
function vBill() {
  const b = S.b,
    done = b.paid >= b.total;
  return (
    head("Bill #" + b.no, "Taiyaar hai") +
    `<div class=narrow><section class="card bill"><h3>${esc(D.shop)}</h3>${kv("Tarikh", b.date)}${kv("Grahak", b.name)}${(b.items || [{ n: b.job, a: b.total }]).map((i) => kv(i.n, rs(i.a))).join("")}${kv("Total", rs(b.total), "tot")}${kv("Mila", rs(b.paid), "g")}${b.total > b.paid ? kv("Baaki", rs(b.total - b.paid), "r") : ""}
  <div class="stamp ${done ? "g" : "r"}">${done ? "PAID" : "BAAKI " + rs(b.total - b.paid)}</div></section>
  <section class=card><h3>Grahak ka WhatsApp number</h3><input class=inp type=tel inputmode=numeric maxlength=13 placeholder="10 digit number" value="${esc((b.phone || "").replace(/^91/, ""))}" oninput="setPhone(this.value)"><small class=mut>Number nahi doge to WhatsApp me contact khud chunna padega.</small></section>
  <button class="btn grn" onclick="wa()">${ic.send} WhatsApp pe bhejo</button><div class=two><button class="btn out" onclick="shareBill()">Share</button><button class="btn out" onclick="copyBill()">Copy</button></div>
  <button class="btn out" onclick="window.print()">${ic.dl} PDF download</button><button class="btn ghost" onclick="go('home')">Naya bill</button></div>`
  );
}
function wa() {
  window.open(
    `https://wa.me/${S.b.phone || ""}?text=${encodeURIComponent(bmsg(S.b))}`,
    "_blank",
  );
}
function shareBill() {
  navigator.share
    ? navigator.share({ text: bmsg(S.b) }).catch(() => {})
    : copyBill();
}
function copyBill() {
  navigator.clipboard
    .writeText(bmsg(S.b))
    .then(() => alert("Bill ka message copy ho gaya"));
}
function remind(n) {
  const b = D.bills.find((x) => x.name == n && !x.cancelled);
  if (!b) return;
  const details = `${D.shop}${D.owner ? " · " + D.owner : ""}${D.upi ? " · UPI: " + D.upi : ""}`;
  window.open(
    `https://wa.me/${b.phone}?text=${encodeURIComponent(`Namaste ${n}, ${rs(pend(n))} baaki hai. Kripya jaldi bhej dein. Dhanyavad – ${details}`)}`,
    "_blank",
  );
  ans(`${n} ko yaad dilane ka message khul gaya.`);
}
function paid(n) {
  if (!confirm(`${n} ke saare bill (${rs(pend(n))}) paid karne hain?`)) return;
  D.bills.forEach((b) => {
    if (b.name == n && !b.cancelled) addPay(b, b.total - b.paid);
  });
  save();
  draw();
}
function viewBill(no) {
  go("bill", { b: D.bills.find((x) => x.no == no) });
}
function editBillNo(no) {
  const b = D.bills.find((x) => x.no == no);
  if (!b || b.cancelled) return;
  const items =
    b.items ||
    (b.labour != null
      ? toItems({ job: b.job, labour: b.labour, material: b.material })
      : [{ n: b.job || "Kaam", a: b.total }]);
  go("confirm", {
    p: {
      name: b.name,
      job: b.job,
      items: items.map((i) => ({ ...i })),
      gst: b.gst || 0,
      total: b.total,
      paid: b.paid,
    },
    ask: 0,
    editNo: b.no,
    back: b.name,
  });
}
function payBill(no) {
  const b = D.bills.find((x) => x.no == no),
    rem = b && !b.cancelled ? b.total - b.paid : 0;
  if (!b || b.cancelled) return;
  const v = prompt("Kitna paisa mila? (baaki " + rs(rem) + ")", rem);
  if (v === null) return;
  addPay(b, Math.max(0, Math.min(numFrom(v), rem)));
  save();
  draw();
}
function delBill(no) {
  no = no || S.editNo;
  const b = D.bills.find((x) => x.no == no);
  if (!b || b.cancelled || !confirm("Yeh bill cancel karna hai? Bill history me rahega.")) return;
  b.cancelled = true; b.cancelledAt = Date.now();
  save();
  D.bills.some((x) => x.name == b.name)
    ? go("cust", { name: b.name })
    : go("khata");
}
function vKhata() {
  if (!D.bills.length)
    return (
      head("Khata", "Kisse kitna baaki") +
      `<div class=narrow><section class="card empty"><p><b>Khata khali hai</b></p><small>Pehla bill banao. Grahak aur unka baaki yahan dikhega.</small><button class="btn" onclick="go('home')">Bill banao</button></section></div>`
    );
  return (
    head("Khata", "Grahak par dabao, bill dekho aur badlo") +
    `<div class=cards>${names()
      .map((n) => {
        const q = pend(n),
          c = D.bills.filter((b) => b.name == n).length;
        return `<section class="card tap" onclick="go('cust',{name:${jsArg(n)}})"><div class=li>${av(n)}<div class=gr><b>${esc(n)}</b><small>${c} bill</small></div><div class=am><b class="${q ? "r" : "g"}">${q ? rs(q) : "Clear"}</b><small>Dekho ›</small></div></div></section>`;
      })
      .join("")}</div>`
  );
}
function vCust() {
  const n = S.name,
    bs = D.bills.filter((b) => b.name == n).sort((a, b) => b.ts - a.ts),
    active = bs.filter((b) => !b.cancelled), q = pend(n), billed = active.reduce((s, b) => s + b.total, 0), received = active.reduce((s, b) => s + b.paid, 0), phone = (bs.find((b) => b.phone) || {}).phone || "";
  return `<header class=top><div><small>Khata · Customer profile</small><h1>${esc(n)}</h1></div><button class=pillb onclick="go('khata')">‹ Wapas</button></header><div class=narrow><section class=card><label>Phone number</label><input class=inp type=tel inputmode=numeric value="${esc(phone.replace(/^91/, ""))}" onchange="setCustomerPhone(${jsArg(n)},this.value)"></section><section class=card>${kv("Total billed", rs(billed))}${kv("Received", rs(received), "g")}${kv("Pending", rs(q), "r")}</section>
  ${q ? `<div class=two><button class="btn out sm" onclick="remind(${jsArg(n)})">Yaad dilao</button><button class="btn grn sm" onclick="paid(${jsArg(n)})">Sab clear karo</button></div>` : ""}
  ${bs
    .map(
      (
         b,
      ) => `<section class=card><div class=li><div class=gr><b>${esc(b.job)}</b><small>Bill #${b.no} · ${esc(b.date)}</small></div><div class=am><b>${rs(b.total)}</b>${pill(b)}</div></div>
  ${b.cancelled ? "" : `<div class=three><button class="btn out sm" onclick="editBillNo(${b.no})">Badlo</button>${b.paid < b.total ? `<button class="btn grn sm" onclick="payBill(${b.no})">Paisa mila</button>` : `<button class="btn out sm" onclick="viewBill(${b.no})">Dekho</button>`}<button class="btn out sm rdt" onclick="delBill(${b.no})">Cancel bill</button></div>`}<small>Payment history: ${(b.pays || (b.paid ? [{a:b.paid,ts:b.ts}] : [])).map((p) => `${rs(p.a)} · ${new Date(p.ts).toLocaleDateString("en-IN")}`).join(", ") || "None"}</small></section>`,
    )
    .join("")}
  <button class="btn out" onclick="statement(${jsArg(n)})">WhatsApp pe hisab bhejo</button><button class=btn onclick="go('home')">+ Naya bill</button></div>`;
}
function vKamai() {
  const m = new Date().getMonth(),
    bs = D.bills.filter((b) => !b.cancelled && new Date(b.ts).getMonth() == m);
  const tb = bs.reduce((s, b) => s + b.total, 0),
    tc = recv(MONTH());
    const top = names()
    .map((n) => [
      n,
      D.bills.filter((b) => b.name == n && !b.cancelled).reduce((s, b) => s + b.total, 0),
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const t = (l, v, c) =>
    `<div class=tile><small>${l}</small><b class="${c || ""}">${v}</b></div>`;
  return (
    head(
      "Kamai Passbook",
      new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
    ) +
    `<div class=narrow><section class=card><h3>${esc(D.shop)} · Income statement</h3><div class=tiles>${t("Total bill", rs(tb))}${t("Mila", rs(tc), "g")}${t("Baaki", rs(tb - tc), "r")}${t("Kaam", bs.length)}${t("Is hafte mila", rs(recv(WEEK())), "g")}</div></section>
  <section class=card><h3>Kiske baaki hai</h3>${owers().map((n) => kv(n, rs(pend(n)))).join("") || "<small>Sab paid</small>"}</section>
  <section class=card><h3>Top grahak</h3>${top.map((x) => kv(x[0], rs(x[1]))).join("")}</section><button class="btn out" onclick="window.print()">${ic.dl} Income statement PDF</button></div>`
  );
}
draw();

function backup() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(D)], { type: "application/json" }),
  );
  a.download =
    "bol-bill-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
}
function restore(inp) {
  const f = inp.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d.bills)) throw 0;
      if (!confirm("Purana data replace hoga. Pakka?")) return;
      D = K.clean(d);
      save();
      go("home");
    } catch (e) {
      alert("Yeh backup file sahi nahi hai");
    }
  };
  r.readAsText(f);
}

// ---- Cloud voice (Sarvam Saaras v4 via our server): used automatically when the server has a key ----
const TRADE_TERMS = [
  "wiring",
  "pipe",
  "labour",
  "material",
  "GST",
  "baaki",
  "udhaar",
  "fitting",
  "repair",
  "khata",
  "bill",
  "silai",
  "installation",
  "geyser",
  "inverter",
];
const keyterms = () => [...new Set([...names(), ...TRADE_TERMS])].slice(0, 50);
function mic() {
  if (S.live) return stopMic();
  (window.CLOUD_STT ? micCloud : micBrowser)();
}
async function micCloud() {
  S.live = 1;
  S.msg = "";
  draw();
  try {
    window.CLOUDREC = startRecording((r, fl) => {
      const l = document.getElementById("lvl"),
        z = document.getElementById("noise");
      if (l) l.style.width = Math.min(100, r * 420) + "%";
      if (z) z.hidden = !(fl > 0.035);
    });
    const { blob, spoke } = await CLOUDREC.done;
    S.live = 0;
    if (!spoke) {
      S.msg = "Kuch sunai nahi diya. Mic ke paas bolo, phir dobara dabao.";
      return draw();
    }
    S.msg = "Samajh raha hoon…";
    draw();
    const fd = new FormData();
    fd.append("audio", blob, "speech.webm");
    fd.append("lang", LC[D.lang] || "hi-IN");
    fd.append("keyterms", JSON.stringify(keyterms()));
    const res = await fetch((window.BB_API || "") + "/api/stt", {
        method: "POST",
        body: fd,
      }),
      j = await res.json();
    if (!res.ok) throw new Error(j.error || "speech service error");
    if (!(j.transcript || "").trim()) {
      S.msg = "Awaaz saaf nahi aayi, dobara bolo.";
      return draw();
    }
    heard = j.transcript;
    handle(j.transcript);
  } catch (e) {
    S.live = 0;
    S.msg =
      ERR[e.name == "NotAllowedError" ? "not-allowed" : ""] ||
      "Cloud voice nahi chali (" +
        esc(e.message) +
        "). Browser mic ya Wispr Flow box use karo.";
    draw();
  }
}

if (Cloud.uid()) Cloud.push(D);
