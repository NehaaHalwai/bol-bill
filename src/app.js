let D = K.load() || K.seed(),
  S = { scr: Cloud.on && !Cloud.uid() && !localStorage.bb_guest ? "auth" : D.lang ? "home" : "lang", msg: "", micCoach: !localStorage.bb_mic_coach, signupStep: 1 },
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
const tr = (key, vars) => I18N.t(key, D.lang || "hg", vars || {});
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
  user: P("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"),
  send: P("M2 21l21-9L2 3v7l15 2-15 2z"),
  dl: P("M11 3h2v9l3-3 1.4 1.4L12 16l-5.4-5.6L8 9l3 3V3zM5 19h14v2H5z"),
  rupee: P("M5 4h14v2H5zm0 4h14v2h-6a5 5 0 0 1-4 4l7 7h-3l-8-8v-2h3a3 3 0 0 0 3-1H5z"),
  whatsapp: P("M12 2a9 9 0 0 0-7.8 13.5L3 22l6.7-1.2A9 9 0 1 0 12 2zm0 16a7 7 0 0 1-3.6-1l-.5-.3-2.8.5.5-2.8-.3-.5A7 7 0 1 1 12 18zm3.8-5.2c-.2-.1-1.2-.6-1.4-.7-.2-.1-.3-.1-.5.1s-.5.7-.7.8-.3.2-.5.1a5.6 5.6 0 0 1-2.8-2.4c-.2-.3.2-.3.6-1.1.1-.2 0-.3 0-.5l-.6-1.4c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3s-.8.8-.8 1.8.8 2.1.9 2.2c.1.2 1.6 2.5 4 3.4 1.5.7 2.1.7 2.9.6.5-.1 1.2-.5 1.4-1 .2-.5.2-.9.1-1s-.2-.2-.5-.3z"),
  check: P("M9 16.2 4.8 12l-1.4 1.4L9 19l12-12-1.4-1.4z"),
};
const rs = (n) => "₹" + Number(n).toLocaleString("en-IN");
const jsArg = (v) => esc(JSON.stringify(String(v == null ? "" : v)));
const names = () => [...new Set(D.bills.map((b) => b.name))];
const pend = (n) => Stats.pendingTotal(n ? D.bills.filter((b) => b.name == n) : D.bills);
const save = () => K.save(D);
// Every payment is stored with its own date, so "this week / this month" is exact.
const addPay = (b, a) => {
  if (a > 0) { (b.pays = b.pays || []).push({ a, ts: Date.now() }); b.paid += a; celebratePayment(); }
};
let celebrateTimer;
function celebratePayment() {
  S.celebrating = true;
  clearTimeout(celebrateTimer);
  celebrateTimer = setTimeout(() => { S.celebrating = false; draw(); }, 1400);
}
const owers = () => Stats.owers(D.bills).map((o) => o.name);
const TRADE_ICON_PATHS = {
  electrician: "M13 2 4 14h6l-1 8 11-14h-7z",
  plumber: "M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13zm0 17a4 4 0 0 1-4-4h2a2 2 0 0 0 2 2z",
  tailor: "M4 20 20 4M5 4l15 16M7 7l3 3m4 4 3 3M4 3l3 3-2 2-3-3zm16 13 3 3-2 2-3-3z",
  carpenter: "M3 5h10l-2-2 2-2 6 6-2 2-2-2v5l-4 4-3-3 4-4H3zm11 9 7 7-2 2-7-7z",
  mechanic: "M22 19.6 13.4 11a6 6 0 0 0-7.7-7.7l3.7 3.7-3.4 3.4-3.7-3.7A6 6 0 0 0 10 14.4l8.6 8.6a2.4 2.4 0 0 0 3.4-3.4z",
};
function tradeIcon(name) {
  const key = String(name || "").toLowerCase();
  const path = TRADE_ICON_PATHS[key] || "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z";
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${path}"/></svg>`;
}
function emptyIllustration(kind) {
  const title = kind === "ledger" ? "Khali khata" : kind === "dues" ? "Abhi koi baaki nahi" : kind === "bills" ? "Abhi koi bill nahi hai" : "Abhi koi hisaab nahi";
  const icon = kind === "dues" ? `<circle cx="80" cy="50" r="28" fill="#e3a008" stroke="#1d2433" stroke-width="4"/><path d="m66 51 9 9 20-22" fill="none" stroke="#1d2433" stroke-width="5"/>` : kind === "bills" ? `<path d="M52 20h42l18 18v48H52z" fill="#fbf7ea" stroke="#1d2433" stroke-width="4"/><path d="M94 20v18h18M63 52h37M63 64h29" stroke="#7a1f2b" stroke-width="4" fill="none"/>` : `<path d="M30 14h100v72H30z" fill="#fbf7ea" stroke="#1d2433" stroke-width="4"/><path d="M46 34h68M46 50h45M46 66h32" fill="none" stroke="#7a1f2b" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="68" r="18" fill="#e3a008" stroke="#1d2433" stroke-width="3"/><path d="m110 68 6 6 11-13" fill="none" stroke="#1d2433" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="empty-art" viewBox="0 0 160 100" role="img" aria-label="${title}">${icon}</svg>`;
}
function tradeHero() {
  const trades = ["electrician", "plumber", "tailor", "carpenter", "mechanic"];
  const props = ["M8 4 2 12h5l-1 7 8-11H9l1-4z", "M8 3C5 8 3 10 3 13a5 5 0 0 0 10 0c0-3-2-5-5-10z", "M3 3l10 14M13 3 3 17M4 7l2-2m5 10 2-2", "M2 4h8L8 2l2-2 5 5-2 2-2-2v5l-4 4-3-3 4-4H2z", "M14 14a5 5 0 0 1-6-6l-4-4 3-2 4 4a5 5 0 0 1 6 6l-2-2-3 3z"];
  return `<svg class="trade-hero" viewBox="0 0 500 100" role="img" aria-label="Five local tradespeople">${trades.map((trade, i) => `<g class="hero-worker" data-trade="${trade}" transform="translate(${i * 100 + 16} 5)" fill="none" stroke="${AVC[i]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="20" r="10" fill="#fbf7ea"/><path d="M14 57c2-15 8-22 16-22s14 7 16 22M15 58h30"/><path d="${props[i]}" transform="translate(52 28)" stroke="#9a6b00"/><path d="M19 20q11-13 22 0" stroke="#e3a008"/></g>`).join("")}</svg>`;
}
function qrCodeBlock(amount, imageFallback) {
  const url = UPI.paymentUrl({ upi: D.upi, shop: D.shop, amount });
  if (url && typeof qrcode === "function") {
    try { const qr = qrcode(0, "M"); qr.addData(url); qr.make(); return `<section class="upi-qr" data-upi="${esc(url)}"><div>${qr.createSvgTag(4, 4)}</div><b>UPI se ${rs(amount)} bharein</b><small>${esc(D.upi)}</small></section>`; } catch (e) {}
  }
  return imageFallback && D.qrImage ? `<section class="upi-qr"><img src="${D.qrImage}" alt="Dukaan ka UPI QR code"><small>UPI QR</small></section>` : "";
}
function countValue(amount, style = "") { return `<b class="count-up ${style}" data-count="${Math.max(0, Math.round(amount))}">${rs(amount)}</b>`; }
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
  const persistent = { micCoach: S.micCoach, live: S.live, liveSince: S.liveSince, micMode: S.micMode, stopping: S.stopping, celebrating: S.celebrating, pendingAudio: S.pendingAudio, audioRecovery: S.audioRecovery, engineStatus: S.engineStatus };
  S = Object.assign({ scr, msg: "" }, persistent, x);
  draw();
}
function setLang(l) {
  D.lang = I18N.languages.includes(l) ? l : "hg";
  save();
  if (Cloud.uid()) Cloud.saveProfile({ lang: D.lang }).catch(() => {});
  go("home");
}
function cycleLanguage() {
  const index = I18N.languages.indexOf(D.lang || "hg");
  setLang(I18N.languages[(index + 1) % I18N.languages.length]);
}
function nav() {
  const a = (k) =>
    (k == "home" && ["home", "confirm", "bill", "quick"].includes(S.scr)) ||
    S.scr == k ||
    (k == "khata" && S.scr == "cust")
      ? "on"
      : "";
  return `<nav class=nav aria-label="Main navigation"><div class=navrow>
    <button class="nav-item home-tab ${a("home")}" onclick="go('home')">${ic.home}<span>Home</span></button>
    <button class="nav-item khata-tab ${a("khata")}" onclick="go('khata')">${ic.book}<span>Khata</span></button>
    <div class=mic-dock>${S.live ? `<small class=mic-status role=status>${S.stopping ? "Ruk raha hoon" : "Sun raha hoon"} · <span class=mic-timer>${micElapsed()}</span></small>` : ""}<button class="mic-nav ${S.live ? "on" : ""}" onclick="mic()" aria-label="${S.live ? "Stop recording" : "Bolo, start voice entry"}" aria-pressed="${!!S.live}">${ic.mic}<b>Bolo</b></button></div>
    <button class="nav-item kamai-tab ${a("kamai")}" onclick="go('kamai')">${ic.chart}<span>Kamai</span></button>
    <button class="nav-item account-tab ${a("account")}" onclick="go('account')">${ic.user}<span>Account</span></button>
  </div>${S.micCoach ? `<div class=mic-coach role=note><span>Pehli baar? Bolo dabao, apne hisaab ki baat seedhi bolo.</span><button aria-label="Close tip" onclick="dismissMicCoach()">×</button></div>` : ""}${S.celebrating ? `<div class="pay-celebrate" role=status>${ic.check}<b>Paisa mil gaya!</b><i>✦</i><i>✦</i><i>✦</i></div>` : ""}</nav>`;
}
function dismissMicCoach() { localStorage.bb_mic_coach = "1"; S.micCoach = false; draw(); }
function micElapsed() {
  const seconds = S.liveSince ? Math.floor((Date.now() - S.liveSince) / 1000) : 0;
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
function animateCounters() {
  if (!root.querySelectorAll || typeof requestAnimationFrame !== "function") return;
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const node of root.querySelectorAll(".count-up[data-count]")) {
    const target = Number(node.dataset.count) || 0;
    if (reduce) { node.textContent = rs(target); continue; }
    const started = performance.now();
    const frame = (time) => {
      const progress = Math.min(1, (time - started) / 500);
      node.textContent = rs(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
const TRADES = ["Electrician", "Plumber", "Tailor", "Carpenter", "Mechanic", "Painter", "Other"];
function vAuth() {
  const up = S.mode == "up", step = S.signupStep || 1, form = S.signup || {};
  const field = (id, label, type = "text", value = "") => `<label class=field for=${id}>${label}<input id=${id} class=inp type=${type} value="${esc(value)}" autocomplete="${id === "a_pw" ? "new-password" : "off"}"></label>`;
  const password = `<div class=password-field>${field("a_pw", "Password (kam se kam 8 akshar)", S.showPassword ? "text" : "password", up ? form.password : S.authPassword || "")}<button class="btn out sm show-password" type=button onclick="togglePassword()">${S.showPassword ? "Password chhupao" : "Password dikhao"}</button></div>`;
  const qr = `<label class=field for=a_qr>Apna payment QR (optional)<input id=a_qr class=inp type=file accept="image/png,image/jpeg,image/webp" onchange="signupQrSelected(this)"></label>${form.qrImage ? `<img class=qr-preview src="${form.qrImage}" alt="Uploaded UPI QR preview">` : ""}`;
  const stepOne = field("a_name", "Aapka naam", "text", form.owner || "") + field("a_email", "Email", "email", form.email || "") + password;
  const trades = TRADES.map((trade) => `<option ${form.trade === trade ? "selected" : ""}>${trade}</option>`).join("");
  const stepTwo = field("a_shop", "Dukaan / kaam ka naam", "text", form.shop || "") + `<label class=field for=a_trade>Kaam ${tradeIcon(({Electrician:"electrician",Plumber:"plumber",Tailor:"tailor",Carpenter:"carpenter",Mechanic:"mechanic"})[form.trade] || "electrician")}<select id=a_trade class=inp>${trades}</select></label>` + field("a_phone", "Mobile number", "tel", form.phone || "") + field("a_upi", "UPI ID (optional)", "text", form.upi || "") + qr + `<label class=field for=a_lang>Bhasha<select id=a_lang class=inp>${["hg", "hi", "mr", "en"].map((l) => `<option value=${l} ${form.lang === l ? "selected" : ""}>${LN[l]}</option>`).join("")}</select></label>`;
  return `<div class=welcome><div class="logo big"><i>बि</i>Bol-Bill</div>${tradeHero()}<h1>${up ? step === 1 ? "Account banao · 1/2" : "Dukaan set karo · 2/2" : "Login karo"}</h1>
  <form class=auth-form onsubmit="event.preventDefault();${up && step === 1 ? "signupNext()" : "authGo()"}">${up ? step === 1 ? stepOne : stepTwo : field("a_email", "Email", "email", S.authEmail || "") + password}<p id=a_msg class=auth-message role=status>${esc(S.msg || "")}</p>
  ${up && step === 1 ? `<button class="btn grn" type=submit>Agla kadam</button>` : `<button class="btn grn" type=submit>${up ? "Account banao" : "Login"}</button>`}</form>
  ${up && step === 2 ? `<button class="text-link" onclick="signupBack()">← Account details badlo</button>` : ""}
  <button class="text-link" onclick="go('auth',{mode:'${up ? "in" : "up"}',signupStep:1,msg:''})">${up ? "Pehle se account hai? Login" : "Naya account banao"}</button>
  <button class="text-link" onclick="guest()">Bina account ke dekho</button></div>`;
}
function signupNext() {
  const value = (id) => ((document.getElementById(id) || {}).value || "").trim();
  const email = value("a_email"), password = (document.getElementById("a_pw") || {}).value || "", owner = value("a_name");
  S.signup = { ...(S.signup || {}), owner, email, password };
  if (!owner) { S.msg = "Apna naam likho."; return draw(); }
  if (!/^\S+@\S+\.\S+$/.test(email)) { S.msg = "Sahi email daalo."; return draw(); }
  if (password.length < 8) { S.msg = "Password kam se kam 8 akshar ka rakho."; return draw(); }
  S.signupStep = 2; S.msg = ""; draw();
}
function signupBack() {
  captureSignupFields();
  S.signupStep = 1; S.msg = ""; draw();
}
function captureSignupFields() {
  const value = (id) => ((document.getElementById(id) || {}).value || "").trim();
  S.signup = { ...(S.signup || {}), shop: value("a_shop"), trade: value("a_trade"), phone: value("a_phone"), upi: value("a_upi"), lang: value("a_lang") || "hg" };
}
function signupQrSelected(input) {
  captureSignupFields();
  readQrInput(input).then((data) => { if (data) { S.signup = { ...(S.signup || {}), qrImage: data }; draw(); } }).catch((error) => { S.msg = error.message; draw(); });
}
function togglePassword() {
  const pw = document.getElementById("a_pw"), email = document.getElementById("a_email"), owner = document.getElementById("a_name");
  if (S.mode === "up" && (S.signupStep || 1) === 1) S.signup = { ...(S.signup || {}), password: pw ? pw.value : "", email: email ? email.value : "", owner: owner ? owner.value : "" };
  else { S.authPassword = pw ? pw.value : ""; S.authEmail = email ? email.value : ""; }
  S.showPassword = !S.showPassword; draw();
}
async function authGo() {
  const v = (i) => ((document.getElementById(i) || {}).value || "").trim(),
    m = (t) => (document.getElementById("a_msg").textContent = t),
    up = S.mode == "up", email = up ? (S.signup || {}).email : v("a_email"), pw = up ? (S.signup || {}).password : (document.getElementById("a_pw") || {}).value || "";
  if (up && S.signupStep === 1) return signupNext();
  if (up) captureSignupFields();
  if (!/^\S+@\S+\.\S+$/.test(email)) return m("Sahi email daalo.");
  if (pw.length < 8) return m("Password kam se kam 8 akshar ka rakho.");
  if (up && !v("a_name")) return m("Apna naam likho.");
  m("Ruko...");
  try {
    if (up) {
      await Cloud.signUp(email, pw);
      const p = { owner_name: (S.signup || {}).owner, shop_name: v("a_shop") || (S.signup || {}).owner, trade: v("a_trade"), phone: v("a_phone"), upi: v("a_upi"), lang: v("a_lang") || "hg" };
      await Cloud.saveProfile(p);
      localStorage["bolbill2:" + Cloud.uid()] = JSON.stringify({ lang: p.lang, shop: p.shop_name, owner: p.owner_name, trade: p.trade, phone: p.phone, upi: p.upi, qrImage: (S.signup || {}).qrImage || "", bills: [], items: Stock.starterItems(p.trade).map((i) => ({ ...i, id: stockId() })), moves: [] });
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
    account: vAccount,
    reminder: vReminder,
    "payment-confirm": vPaymentConfirm,
    quick: vQuick,
    diag: vDiag,
    inventory: vInventory,
    "stock-confirm": vStockConfirm,
    advice: vAdvice,
  }[S.scr];
  const offline = typeof navigator !== "undefined" && navigator.onLine === false ? `<section class="card warn" role=status>Offline. Cloud backup internet aate hi dobara hoga.</section>` : "";
  const engine = S.engineStatus ? `<section class="card stt-engine" role=status>${esc(S.engineStatus)}</section>` : "";
  const cloudOff = !(window.BB_SB && window.BB_SB.url && window.BB_SB.key) ? `<section class="cloud-off" role=status>${tr("cloud.disabled")}</section>` : "";
  const markup = (S.scr == "lang" || S.scr == "auth" ? f() : nav() + offline + engine + `<main>${f()}</main>`);
  root.innerHTML = I18N.localizeHtml(cloudOff + markup, D.lang || "hg");
  if (S.micCoach && !localStorage.bb_mic_coach) localStorage.bb_mic_coach = "1";
  animateCounters();
  if (prev != S.scr) {
    scrollTo(0, 0);
    prev = S.scr;
  }
}
function vLang() {
  return `<div class=welcome><div class=logo big><i>बि</i>Bol-Bill</div>${tradeHero()}<h1>Bolo. Bill ban gaya.</h1><p class=mut>Apni bhasha chuno</p>${["hi", "mr", "hg", "en"].map((l) => `<button class="lang" onclick="setLang('${l}')">${LN[l]}<span>›</span></button>`).join("")}</div>`;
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
    return `<div class=empty>${emptyIllustration("ledger")}<p>Abhi koi bill nahi hai</p><small>Neeche Bolo dabao aur pehla bill banao.</small></div>`;
  if (!list.length)
    return `<div class=empty><small>Koi grahak nahi mila</small></div>`;
  return list
    .map(
      (c) =>
        `<div class="li tap" onclick="go('cust',{name:${jsArg(c.n)}})">${av(c.n)}<div class=gr><b>${esc(c.n)}</b><small>${D.bills.filter((b) => b.name == c.n).length} bill</small></div><div class=am><b class="${c.q ? "r" : "g"}">${c.q ? rs(c.q) : "Clear"}</b></div></div>`,
    )
    .join("");
}
const stockId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "i" + Date.now() + Math.random().toString(36).slice(2, 8));
function stockValue(name) { return (D.items || []).find((i) => i.name.toLowerCase() === String(name || "").toLowerCase()); }
function addInventoryItem() {
  const name = document.getElementById("stock_name").value.trim(), unit = document.getElementById("stock_unit").value.trim() || "piece", low = numFrom(document.getElementById("stock_low").value);
  if (!name) return;
  if (!D.items) D.items = [];
  const existing = stockValue(name);
  if (existing) { existing.unit = unit; existing.low = low; }
  else D.items.push({ id: stockId(), name: clean(name), unit: clean(unit), low });
  save(); draw();
}
function stockDraftInput(key, value) { if (S.stockDraft) { S.stockDraft[key] = value; if (key === "itemName") S.stockDraft.item = null; S.stockOverstockArmed = false; const total = document.getElementById("stock_total"); if (total) total.textContent = rs((Number(S.stockDraft.qty) || 0) * (Number(S.stockDraft.rate) || 0)); } }
function confirmStockChange(allowShort = false) {
  const d = S.stockDraft || {}, qty = Number(d.qty), rate = Number(d.rate), name = String(d.itemName || "").trim();
  if (!name || !(qty > 0) || !(rate >= 0) || d.qty === null || d.rate === null || d.rate === "") { S.msg = tr("inventory.missing"); return draw(); }
  let item = d.item && D.items.find((i) => i.id === d.item) || stockValue(name);
  if (!item) { item = { id: stockId(), name: clean(name), unit: "piece", low: 0 }; D.items.push(item); }
  if (d.intent === "sell") {
    const check = Stock.canSell(item, D.moves || [], qty);
    if (!check.ok && !allowShort) { S.stockShortage = check; S.stockOverstockArmed = true; S.msg = tr("inventory.overstock", { available: check.available, shortage: check.shortage }); return draw(); }
    if (!check.ok && allowShort && !S.stockOverstockArmed) return;
  }
  D.moves.push({ id: stockId(), item: item.id, type: d.intent, qty, rate, ts: Date.now(), customer: clean(d.customer || ""), bill: clean(d.bill || "") });
  save(); const speech = tr("inventory.saved") + " " + tr("inventory.voiceStock", { item: item.name, qty: Stock.stockLeft(item, D.moves), unit: item.unit });
  S.stockDraft = null; S.msg = ""; S.stockOverstockArmed = false; go("inventory"); say(speech, D.lang);
}
function vStockConfirm() {
  const d = S.stockDraft || {}, item = d.item && D.items.find((i) => i.id === d.item), selectedName = item ? item.name : d.itemName || "";
  const qty = d.qty == null ? "" : d.qty, rate = d.rate == null ? "" : d.rate;
  const select = D.items.length ? `<label class=field>${tr("inventory.item")}<select class=inp id=stock_item onchange="setStockItem(this.value)"><option value="">${tr("inventory.item")}</option>${D.items.map((i) => `<option value="${esc(i.id)}" ${i.id === d.item ? "selected" : ""}>${esc(i.name)}</option>`).join("")}</select></label>` : "";
  const warn = S.msg ? `<p class="st ${S.stockOverstockArmed ? "warn" : ""}" role=alert>${esc(S.msg)}</p>` : "";
  return head(tr("inventory.confirm"), d.intent === "sell" ? tr("inventory.sell") : tr("inventory.buy")) + `<div class=narrow><section class=card>${select}<label class=field>${tr("inventory.item")}<input class=inp value="${esc(selectedName)}" oninput="stockDraftInput('itemName',this.value)"></label><label class=field>${tr("inventory.qty")}<input class=inp type=number min=0 step=any value="${esc(qty)}" oninput="stockDraftInput('qty',this.value)"></label><label class=field>${tr("inventory.rate")}<input class=inp type=number min=0 step=any value="${esc(rate)}" oninput="stockDraftInput('rate',this.value)"></label><label class=field>${tr("inventory.customer")}<input class=inp value="${esc(d.customer || "")}" oninput="stockDraftInput('customer',this.value)"></label><label class=field>${tr("inventory.bill")}<input class=inp value="${esc(d.bill || "")}" oninput="stockDraftInput('bill',this.value)"></label><p>${esc(selectedName || tr("inventory.item"))} · ${qty || "—"} × ${rate || "—"} = <b id=stock_total>${rs((Number(qty) || 0) * (Number(rate) || 0))}</b></p>${warn}<button class="btn grn" onclick="confirmStockChange(${S.stockOverstockArmed ? "true" : "false"})">${S.stockOverstockArmed ? tr("inventory.record") : tr("inventory.confirm")}</button><button class="btn ghost" onclick="go('inventory')">${tr("common.cancel")}</button></section></div>`;
}
function setStockItem(id) { const item = D.items.find((i) => i.id === id); if (item && S.stockDraft) { S.stockDraft.item = id; S.stockDraft.itemName = item.name; draw(); } }
function beginStockMove(type) {
  const itemId = document.getElementById("stock_move_item").value;
  const qty = document.getElementById("stock_move_qty").value, rate = document.getElementById("stock_move_rate").value;
  const item = D.items.find((i) => i.id === itemId);
  go("stock-confirm", { stockDraft: { intent: type, item: itemId || null, itemName: item?.name || "", qty: qty ? Number(qty) : null, rate: rate ? Number(rate) : null, customer: document.getElementById("stock_customer").value.trim(), bill: document.getElementById("stock_bill").value.trim() } });
}
function vInventory() {
  const items = D.items || [], moves = D.moves || [];
  const list = items.length ? items.map((item) => { const left = Stock.stockLeft(item, moves), low = left <= item.low; return `<div class="li"><div class=gr><b>${esc(item.name)} ${low ? `<em class="pill r">${tr("inventory.lowBadge")}</em>` : ""}</b><small>${left} ${esc(item.unit)} · ${tr("inventory.value")}: ${rs(Math.max(0,left) * (Stock.averageCost(item,moves) || 0))}</small></div></div>`; }).join("") : `<div class=empty>${emptyIllustration("ledger")}<p>${tr("inventory.empty")}</p></div>`;
  const options = items.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("");
  return head(tr("inventory.title"), `${tr("inventory.value")}: ${rs(Stock.valueInStock(items,moves))} · ${tr("inventory.profit")}: ${rs(Stock.profit("month",moves,items))}`) + `<div class=narrow>${inventoryCharts(items,moves)}<section class=card>${list}</section><section class=card><h2>${tr("inventory.addItem")}</h2><label class=field>${tr("inventory.item")}<input id=stock_name class=inp></label><label class=field>${tr("inventory.unit")}<input id=stock_unit class=inp value="piece"></label><label class=field>${tr("inventory.low")}<input id=stock_low class=inp type=number min=0 value=1></label><button class="btn grn" onclick="addInventoryItem()">${tr("inventory.addItem")}</button></section><section class=card><h2>${tr("inventory.buy")}</h2><label class=field>${tr("inventory.item")}<select id=stock_move_item class=inp>${options}</select></label><label class=field>${tr("inventory.qty")}<input id=stock_move_qty class=inp type=number min=0 step=any></label><label class=field>${tr("inventory.rate")}<input id=stock_move_rate class=inp type=number min=0 step=any></label><label class=field>${tr("inventory.customer")}<input id=stock_customer class=inp></label><label class=field>${tr("inventory.bill")}<input id=stock_bill class=inp></label><button class="btn out" onclick="beginStockMove('buy')">${tr("inventory.buy")}</button><button class="btn grn" onclick="beginStockMove('sell')">${tr("inventory.sell")}</button></section></div>`;
}
const chartText = (x) => esc(String(x == null ? "" : x));
function inventoryCharts(items, moves) {
  const best = Stock.bestSellers("month", moves, items).slice(0, 5);
  const barSvg = (className, title, labels, values, colors = []) => {
    const max = Math.max(1, ...values);
    return `<svg class="stock-chart ${className}" viewBox="0 0 320 142" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><path d="M12 110h296" stroke="#cbbd98"/>${values.map((v, i) => { const x = 20 + i * (280 / Math.max(1, values.length)); const h = v ? Math.max(2, v / max * 76) : 2; return `<g><rect x="${x}" y="${108 - h}" width="${Math.min(28, 180 / Math.max(1, values.length))}" height="${h}" rx="3" fill="${colors[i] || "#e3a008"}"/><text x="${x + 12}" y="${Math.max(14, 104 - h)}" text-anchor="middle">${chartText(v)}</text><text x="${x + 12}" y="130" text-anchor="middle">${chartText(labels[i]).slice(0, 12)}</text></g>`; }).join("")}</svg>`;
  };
  const stocks = items.map((item) => ({ item, qty: Stock.stockLeft(item, moves) }));
  const sales = Stock.salesByDay(moves, 7), profit = Stock.profitByDay(moves, 7);
  const line = (values, maxAbs) => values.map((value, i) => `${20 + i * 46},${100 - ((value + maxAbs) / (2 * maxAbs)) * 72}`).join(" ");
  const maxAbs = Math.max(1, ...sales.map(Math.abs), ...profit.map(Math.abs));
  const dates = sales.map((_, i) => I18N.formatDate(Date.now() - (6 - i) * 86400000, D.lang, { day: "numeric" }));
  const trend = `<svg class="stock-chart sales-profit-chart" viewBox="0 0 320 132" role="img" aria-label="${esc(tr("inventory.chart.trend"))}"><title>${esc(tr("inventory.chart.trend"))}</title><path d="M12 64h296" stroke="#cbbd98"/><polyline points="${line(sales, maxAbs)}" fill="none" stroke="#7a1f2b" stroke-width="3"/><polyline points="${line(profit, maxAbs)}" fill="none" stroke="#2f6b4a" stroke-width="3"/>${dates.map((d, i) => `<text x="${20 + i * 46}" y="124" text-anchor="middle">${chartText(d)}</text>`).join("")}<text x="14" y="12" fill="#7a1f2b">${esc(tr("inventory.chart.sales"))}</text><text x="168" y="12" fill="#2f6b4a">${esc(tr("inventory.profit"))}</text></svg>`;
  return `<section class="card inventory-charts"><h2>${tr("inventory.chart.best")}</h2>${barSvg("best-sellers-chart", tr("inventory.chart.best"), best.map((x) => x.name), best.map((x) => x.qty))}<h2>${tr("inventory.chart.stock")}</h2>${barSvg("stock-left-chart", tr("inventory.chart.stock"), stocks.map((x) => x.item.name), stocks.map((x) => x.qty), stocks.map((x) => x.qty <= x.item.low ? "#b42318" : "#e3a008"))}<h2>${tr("inventory.chart.trend")}</h2>${trend}</section>`;
}
function openAdvice() {
  const advice = Advice.compute({ items: D.items || [], moves: D.moves || [], bills: D.bills || [], now: Date.now(), lang: D.lang }, { Stock, Stats, I18N });
  go("advice", { advice, adviceTips: advice.tips, adviceLoading: true });
  Advice.rewrite(Advice.payload(advice, D.lang), advice.tips).then((tips) => { if (S.scr === "advice") { S.adviceTips = tips; S.adviceLoading = false; draw(); } });
}
function sayAdvice() { const tips = S.adviceTips || (S.advice && S.advice.tips) || []; if (tips.length) say(tips.join(". "), D.lang); }
function vAdvice() {
  const advice = S.advice || Advice.compute({ items: D.items || [], moves: D.moves || [], bills: D.bills || [], now: Date.now(), lang: D.lang }, { Stock, Stats, I18N });
  const tips = S.adviceTips || advice.tips;
  return head(tr("advice.title"), tr("advice.note")) + `<div class=narrow><section class=card><ul class=advice-list>${tips.map((tip) => `<li>${esc(tip)}</li>`).join("")}</ul><small>${S.adviceLoading ? tr("advice.loading") : ""}</small><button class="btn out" onclick="sayAdvice()">${tr("advice.pucho")}</button></section></div>`;
}
function vHome() {
  const debtors = Stats.owers(D.bills).slice(0, 5), n = debtors.length;
  const period = ["today", "week", "month"].includes(S.period) ? S.period : "today";
  const labels = { today: "home.day", week: "home.week", month: "home.month" };
  const earned = Stats.earned(D.bills, period), pending = Stats.pending(D.bills, period);
  const bars = Stats.dailyReceived(D.bills);
  const maxBar = Math.max(1, ...bars);
  const chart = `<svg class=period-chart viewBox="0 0 280 92" role=img aria-label="${esc(tr("home.chart"))}"><title>${esc(tr("home.chart"))}</title><path d="M8 76.5h264" stroke="#cbbd98" stroke-width="1"/>${bars.map((value, i) => {
    const h = value ? Math.max(3, Math.round(value / maxBar * 56)) : 2, x = 18 + i * 39;
    return `<g><rect x="${x}" y="${76 - h}" width="20" height="${h}" rx="3" fill="${i === 6 ? "#7a1f2b" : "#e3a008"}"/><text x="${x + 10}" y="89" text-anchor="middle">${esc(I18N.formatDate(Date.now() - (6 - i) * 86400000, D.lang, { day: "numeric" }))}</text></g>`;
  }).join("")}</svg>`;
  const periodTabs = ["today", "week", "month"].map((key) => `<button class="period-tab ${period === key ? "on" : ""}" aria-pressed="${period === key}" onclick="setPeriod('${key}')">${tr(labels[key])}</button>`).join("");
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
  const metric = (label, value, color = "") => `<div class=tile><small>${label}</small>${countValue(value, color)}</div>`;
  const topDebtors = debtors.length ? debtors.map((customer) => {
    return `<div class="li debtor"><div class=gr><b>${esc(customer.name)}</b><small>${rs(customer.amount)} ${tr("home.pending")}</small></div><div class=debtor-actions><button class="icon-action" aria-label="${esc(tr("home.whatsappReminder"))}: ${esc(customer.name)}" onclick="remind(${jsArg(customer.name)})">${ic.whatsapp}<span>Yaad</span></button><button class="btn grn sm" onclick="paid(${jsArg(customer.name)})">Paisa mila</button></div></div>`;
  }).join("") : `<div class=empty>${emptyIllustration("dues")}<p>Abhi koi baaki nahi</p><small>Har payment ka hisaab yahin dikhega.</small></div>`;
  const languageNext = I18N.languages[(I18N.languages.indexOf(D.lang || "hg") + 1) % I18N.languages.length];
  const emptyBills = D.bills.some((b) => !b.cancelled) ? "" : `<div class="empty home-empty">${tradeHero()}${emptyIllustration("bills")}<p>Abhi koi bill nahi hai</p><small>Neeche Bolo dabao aur pehla bill banao.</small></div>`;
  const recovery = S.audioRecovery ? `<section class="card audio-recovery" role=alert><h2>${S.pendingAudio ? tr("voice.keepAudio") : tr("voice.manualFallback")}</h2>${S.pendingAudio ? `<audio controls src="${esc(S.pendingAudioUrl || "")}" aria-label="Saved recording"></audio>` : ""}<textarea id=audio_manual class=inp rows=3 placeholder="Ramesh ka fan repair, labour 2000">${esc(S.say || "")}</textarea><button class="btn grn" onclick="manualAudioGo()">${tr("voice.useTyped")}</button></section>` : "";
  return `<div class=narrow><header class=top><div><small>Namaste${D.owner ? ", " + esc(D.owner) : ""}</small><h1>${esc(D.shop)}</h1>${D.trade ? `<small class=trade-label>${tradeIcon(({Electrician:"electrician",Plumber:"plumber",Tailor:"tailor",Carpenter:"carpenter",Mechanic:"mechanic"})[D.trade] || "mechanic")}${esc(D.trade)}</small>` : ""}</div><button class=pillb aria-label="Change language to ${LN[languageNext]}" onclick="cycleLanguage()">${LN[D.lang]} ↻</button></header>
  ${recovery}
  <section class="card money-card"><div class=section-heading><h2>Mera Hisaab</h2><small>${I18N.formatDate(Date.now(), D.lang, { weekday:"short",day:"numeric",month:"short" })}</small></div><div class=period-selector role=group aria-label="Choose period">${periodTabs}</div><div class=two period-metrics>${metric("Kamaya",earned,"g")}${metric("Baaki",pending,"r")}</div><div class=chart-heading>${tr("home.chart")}</div>${chart}<button class="btn out pucho" onclick="speakPeriod()">${ic.mic} Pucho</button></section>
  <section class="card app-example"><small>Aise bolke dekho</small><p>Bolo: Ramesh ka fan repair, labour 2000, material 1500</p></section>
  <section class="card inventory-home"><div class=section-heading><h2>${tr("inventory.title")}</h2><button class="text-link" onclick="go('inventory')">${tr("inventory.open")}</button></div><small>${(D.items || []).length} · ${Stock.lowStock(D.items || [],D.moves || []).length} ${tr("inventory.lowBadge")}</small></section>
  <section class="card advice-home"><div class=section-heading><h2>${tr("advice.title")}</h2><button class="text-link" onclick="openAdvice()">${tr("advice.open")}</button></div><small>${tr("advice.note")}</small></section>
  <section class=card><div class=section-heading><h2>Kiske baaki hai</h2><button class="text-link compact" onclick="go('khata')">Sab dekho →</button></div>${topDebtors}</section>
  <input class=srch aria-label="Grahak dhundo" placeholder="Grahak dhundo" value="${esc(S.q || "")}" oninput="S.q=this.value;document.getElementById('cl').innerHTML=custRows()"><div class=ftabs>${ft}</div>
  <section class=card id=cl style="padding:4px 14px">${emptyBills || custRows()}</section></div>`;
}
function setPeriod(period) { S.period = period; draw(); }
function speakPeriod() {
  const period = ["today", "week", "month"].includes(S.period) ? S.period : "today";
  say(tr(`home.period.${period}Answer`, { earned: Stats.earned(D.bills, period).toLocaleString("en-IN"), pending: Stats.pending(D.bills, period).toLocaleString("en-IN") }), D.lang);
}
function vAccount() {
  return `${head("Account", "Mera account")}<div class=narrow><section class=card><p class=mut>${Cloud.uid() ? esc(Cloud.email()) + (D.trade ? " · " + esc(D.trade) : "") : "Guest mode: data sirf is phone par hai"}</p>${Cloud.uid() ? `<p class=mut>Cloud backup: ${{ ok: "ho gaya ✓", offline: "internet aate hi hoga" }[Cloud.state] || "chalu hai"}</p>` : ""}<button class="btn out sm" onclick="logout()">${Cloud.uid() ? "Logout" : "Login / Sign up"}</button></section>
  <details class=card open><summary>Dukaan aur payment details</summary><label class=field for=shop_name>Dukaan ka naam<input id=shop_name class=inp value="${esc(D.shop)}" onchange="saveShopSettings()"></label><label class=field for=owner_name>Aapka naam<input id=owner_name class=inp value="${esc(D.owner || "")}" onchange="saveShopSettings()"></label><label class=field for=upi_id>UPI ID<input id=upi_id class=inp value="${esc(D.upi || "")}" placeholder="naam@bank" onchange="saveShopSettings()"></label><label class=field for=upi_image>Ya apna QR image upload karein<input id=upi_image class=inp type=file accept="image/png,image/jpeg,image/webp" onchange="saveUpiQr(this)"></label>${D.qrImage ? `<img class=qr-preview src="${D.qrImage}" alt="Saved UPI QR image">` : ""}${qrCodeBlock(pend(),true)}<p class=st id=settings_msg role=status></p></details>
  <details class=card><summary>Backup (data surakshit rakho)</summary><button class="btn out sm" onclick="backup()">Backup download karo</button><button class="btn out sm" onclick="go('diag')">Device check</button><label class="btn out sm" style="cursor:pointer">Backup restore karo<input type=file accept=".json,application/json" hidden onchange="restore(this)"></label><small class=mut>Data sirf is browser me save hota hai. Regular backup lo.</small></details><details class=phrase-details><summary>Phrase type karke bill banao</summary>${flowCard()}</details></div>`;
}
function saveShopSettings() {
  const shop = document.getElementById("shop_name"), owner = document.getElementById("owner_name"), upi = document.getElementById("upi_id");
  if (shop && shop.value.trim()) D.shop = clean(shop.value.trim());
  if (owner) D.owner = clean(owner.value.trim());
  if (upi) D.upi = clean(upi.value.trim());
  save(); draw();
}
function readQrInput(input) {
  const file = input && input.files && input.files[0];
  if (!file) return Promise.resolve("");
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 524288) return Promise.reject(new Error("PNG, JPG, ya WebP QR 512 KB se chhota hona chahiye."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("QR image read nahi ho paayi."));
    reader.readAsDataURL(file);
  });
}
function saveUpiQr(input) {
  const message = document.getElementById("settings_msg");
  readQrInput(input).then((data) => {
    if (!data) return;
    D.qrImage = data; save(); draw();
  }).catch((error) => { if (message) message.textContent = error.message; });
}
function vPaymentConfirm() {
  const p = S.payment;
  return `${head("Payment confirmation", "Check before saving")}${`<div class=narrow><section class="card sheet"><h2>${esc(p.name)}</h2>${kv("Amount received", rs(p.amount), "g")}${kv("New pending", rs(p.pending), p.pending ? "r" : "g")}</section><button class="btn grn" onclick="confirmVoicePayment()">Confirm payment</button><button class="btn ghost" onclick="go('home')">Cancel</button></div>`}`;
}
function vReminder() {
  const n = S.customer, b = D.bills.find((bill) => bill.name === n && !bill.cancelled), amount = pend(n);
  if (!b) return `${head("Reminder", "Grahak ka hisaab") }<div class=narrow><p>Grahak nahi mila.</p><button class="btn out" onclick="go('home')">Wapas</button></div>`;
  const payLink = UPI.paymentUrl({ upi: D.upi, shop: D.shop, amount });
  return `${head("Payment reminder", n)}<div class=narrow><section class=card>${kv("Baaki amount",rs(amount),"r")}${kv("Dukaan",D.shop)}${D.owner ? kv("Owner",D.owner) : ""}${qrCodeBlock(amount,true)}${payLink ? `<p class=st>UPI link: <a href="${esc(payLink)}">${esc(payLink)}</a></p>` : ""}</section><button class="btn grn" onclick="sendReminder(${jsArg(n)})">${ic.whatsapp} WhatsApp reminder bhejo</button><button class="btn out" onclick="go('cust',{name:${jsArg(n)}})">Khata dekho</button></div>`;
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
  S.micMode = "browser";
  S.liveSince = Date.now();
  startMicClock();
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
      S.liveSince = 0;
      stopMicClock();
      S.msg = ERR[e] || "Awaaz saaf nahi aayi, dobara bolo.";
      draw();
    },
    () => {
      clearTimeout(idle);
      stopMeter();
      if (!S.live) return;
      S.live = 0;
      S.liveSince = 0;
      stopMicClock();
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
let micClock;
function startMicClock() {
  if (typeof setInterval !== "function") return;
  clearInterval(micClock);
  micClock = setInterval(() => {
    const node = root.querySelector && root.querySelector(".mic-timer");
    if (node) node.textContent = micElapsed();
  }, 1000);
}
function stopMicClock() { if (typeof clearInterval === "function") clearInterval(micClock); micClock = null; }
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
  const due = pend(n), payLink = UPI.paymentUrl({ upi: D.upi, shop: D.shop, amount: due });
  const t =
    `${D.shop}${D.owner ? " · " + D.owner : ""}${D.upi ? "\nUPI: " + D.upi : ""}${payLink ? "\nPay online: " + payLink : ""}\nHisab: ${n}\n` +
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
  const rawX = raw.toLowerCase();
  const stockCmd = Stock.parseCommand(raw, D.items || []);
  if (stockCmd.intent === "stock") {
    const item = stockCmd.item && D.items.find((i) => i.id === stockCmd.item);
    if (!item) return ans(tr("inventory.missing"));
    return ans(tr("inventory.voiceStock", { item: item.name, qty: Stock.stockLeft(item, D.moves || []), unit: item.unit }));
  }
  if (stockCmd.intent === "lowStock") {
    const list = Stock.lowStock(D.items || [], D.moves || []).map((i) => `${i.name} ${Stock.stockLeft(i,D.moves || [])} ${i.unit}`).join(", ") || tr("home.noDues");
    return ans(tr("inventory.voiceLow", { list }));
  }
  if (stockCmd.intent === "bestSellers") {
    const best = Stock.bestSellers("all", D.moves || [], D.items || [])[0];
    return ans(tr("inventory.voiceBest", { item: best ? best.name : tr("inventory.empty") }));
  }
  if (stockCmd.intent === "buy" || stockCmd.intent === "sell") {
    go("stock-confirm", { stockDraft: stockCmd, msg: stockCmd.missing.length ? tr("inventory.missing") : "" });
    say(stockCmd.missing.length ? tr("inventory.missing") : `${stockCmd.itemName}, ${stockCmd.qty} × ${stockCmd.rate} = ${stockCmd.total}. ${tr("inventory.confirm")}`, D.lang);
    return;
  }
  const monthQuery = /(mahine|mahina|mahinyat|month|महिन्यात|महिना)/.test(rawX) && /(kamaya|kamai|mila|mile|kamavale|kamavle|कमाया|कमावले)/.test(rawX);
  const weekQuery = /(hafte|hafta|week|आठवड्यात|आठवडा)/.test(rawX) && /(kamaya|kamai|mila|mile|कमाया|कमावले)/.test(rawX);
  const todayQuery = /(aaj|आज)/.test(rawX) && /(kitna|kitne|kiti|kamaya|kamai|mila|mile|कमाया|कमावले|किती)/.test(rawX);
  if (todayQuery) return ans(tr("home.period.todayAnswer", { earned: Stats.earned(D.bills, "today").toLocaleString("en-IN"), pending: Stats.pending(D.bills, "today").toLocaleString("en-IN") }));
  if (monthQuery) return ans(tr("home.period.monthAnswer", { earned: Stats.earned(D.bills, "month").toLocaleString("en-IN"), pending: Stats.pending(D.bills, "month").toLocaleString("en-IN") }));
  if (weekQuery) return ans(tr("home.period.weekAnswer", { earned: Stats.earned(D.bills, "week").toLocaleString("en-IN"), pending: Stats.pending(D.bills, "week").toLocaleString("en-IN") }));
  const asksOwers = /(kiske|kisse|kis kis|kaun|kitne|kitna|kiti).*baaki|baaki.*(kiske|kisse|kaun|kitne|kitna|kiti)/.test(x);
  if (asksOwers) {
    const list = Stats.owers(D.bills).slice(0, 5).map((customer) => `${customer.name} ₹${customer.amount.toLocaleString("en-IN")}`).join(", ") || tr("home.noDues");
    return ans(tr("home.owersAnswer", { list }));
  }
  if (/kitn(?:a|e|i)|kiti/.test(x) && /baaki/.test(x) && nm)
    return ans(tr("home.owersAnswer", { list: `${nm} ₹${pend(nm).toLocaleString("en-IN")}` }));
  const amt = (x.match(/\d[\d,]*/) || [""])[0].replace(/,/g, "");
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
  if (/(kitna|kitne|kiti).*baaki|baaki.*(kitna|kitne|kiti)/.test(x) && !nm)
    return ans(tr("home.owersAnswer", { list: `₹${Stats.pendingTotal(D.bills).toLocaleString("en-IN")}` }));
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
  if (paidAmt > 0) { celebratePayment(); draw(); }
  say("Bill taiyaar. WhatsApp pe bhejo?", D.lang);
}
const bmsg = (b) =>
  `${D.shop}${D.owner ? "\nOwner: " + D.owner : ""}${D.upi ? "\nUPI: " + D.upi : ""}${D.upi ? "\nPay online: " + UPI.paymentUrl({upi:D.upi,shop:D.shop,amount:Math.max(0,b.total-b.paid)}) : ""}\nBill #${b.no} (${b.date})\nGrahak: ${b.name}\n${b.job}: ${rs(b.total)}\nMila: ${rs(b.paid)}\n${b.paid >= b.total ? "Dhanyavad!" : "Baaki: " + rs(b.total - b.paid)}`;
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
  <div class="stamp ${done ? "g" : "r"}">${done ? "PAID" : "BAAKI " + rs(b.total - b.paid)}</div></section>${qrCodeBlock(Math.max(0,b.total-b.paid),true)}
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
  if (!D.bills.some((b) => b.name === n && !b.cancelled)) return;
  return go("reminder", { customer: n });
}
function sendReminder(n) {
  const b = D.bills.find((x) => x.name == n && !x.cancelled);
  if (!b) return;
  const amount = pend(n), payLink = UPI.paymentUrl({upi:D.upi,shop:D.shop,amount});
  const details = `${D.shop}${D.owner ? " · " + D.owner : ""}${D.upi ? " · UPI: " + D.upi : ""}${payLink ? " · Pay: " + payLink : ""}`;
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
      `<div class=narrow><section class="card empty">${emptyIllustration("ledger")}<p><b>Khata khali hai</b></p><small>Pehla bill banao. Grahak aur unka baaki yahan dikhega.</small><button class="btn" onclick="go('home')">Bill banao</button></section></div>`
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
  ${q ? `<div class=two><button class="btn out sm" onclick="remind(${jsArg(n)})">${ic.whatsapp} Yaad dilao</button><button class="btn grn sm" onclick="paid(${jsArg(n)})">${ic.check} Sab clear karo</button></div>` : ""}${qrCodeBlock(q,true)}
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
  const today = Stats.earnedToday(D.bills), week = Stats.earnedWeek(D.bills), month = Stats.earnedMonth(D.bills), pending = Stats.pendingTotal(D.bills), billedToday = Stats.billedToday(D.bills);
  const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime(),
    bs = D.bills.filter((b) => !b.cancelled && b.ts >= start && b.ts <= Date.now());
  const tb = bs.reduce((s, b) => s + b.total, 0),
    tc = month;
    const top = names()
    .map((n) => [
      n,
      D.bills.filter((b) => b.name == n && !b.cancelled).reduce((s, b) => s + b.total, 0),
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const t = (l, v, c) => {
    const amount = /^₹/.test(String(v)) ? Number(String(v).replace(/[₹,]/g, "")) : null;
    return `<div class=tile><small>${esc(l)}</small>${amount === null ? `<b class="${esc(c || "")}">${esc(v)}</b>` : countValue(amount,c)}</div>`;
  };
  return (
    head(
      "Kamai Passbook",
      new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
    ) +
    `<div class=narrow><section class=card><h3>${esc(D.shop)} · Income statement</h3><div class=tiles>${t("Aaj mila", rs(today), "g")}${t("Aaj bill", rs(billedToday))}${t("Is hafte", rs(week), "g")}${t("Is mahine", rs(month), "g")}${t("Total baaki", rs(pending), "r")}${t("Mahine ke bill", rs(tb))}${t("Mahine ka kaam", bs.length)}</div></section>
  <section class=card><h3>Kiske baaki hai</h3>${Stats.owers(D.bills).map((o) => kv(o.name, rs(o.amount))).join("") || "<small>Sab paid</small>"}</section>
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
  if (S.live) {
    if (S.micMode === "cloud") {
      S.stopping = true;
      if (window.CLOUDREC) CLOUDREC.stop();
      draw();
      return;
    }
    if (S.micMode === "native") {
      S.stopping = true;
      Promise.resolve(window.BBNativeSpeech?.stop?.() || window.Capacitor?.Plugins?.SpeechRecognition?.stop?.()).catch(() => {});
      draw();
      return;
    }
    const phrase = heard;
    stopMic();
    S.live = 0; S.liveSince = 0; stopMicClock();
    return phrase.length >= 4 ? handle(phrase) : draw();
  }
  S.stopping = false;
  if (isNativeSpeech() && (navigator.onLine === false || !window.CLOUD_STT)) return micNative();
  return (window.CLOUD_STT ? micCloud : micBrowser)();
}
function isNativeSpeech() {
  return !!(window.Capacitor?.isNativePlatform?.() && (window.BBNativeSpeech || window.Capacitor?.Plugins?.SpeechRecognition));
}
async function micNative() {
  S.live = 1; S.micMode = "native"; S.liveSince = Date.now(); S.stopping = false;
  S.engineStatus = tr("voice.engineNative"); startMicClock(); draw();
  try {
    const text = await listenNative(D.lang);
    S.live = 0; S.liveSince = 0; S.stopping = false; stopMicClock();
    if (!text) throw new Error("no speech");
    S.audioRecovery = false; clearPendingAudio();
    S.engineStatus = tr("voice.engineNative");
    heard = text; handle(text);
  } catch {
    S.live = 0; S.liveSince = 0; S.stopping = false; stopMicClock();
    S.audioRecovery = true; S.scr = "home"; S.engineStatus = S.pendingAudio ? tr("voice.keepAudio") : tr("voice.manualFallback"); draw();
  }
}
function clearPendingAudio() {
  if (S.pendingAudioUrl && URL.revokeObjectURL) URL.revokeObjectURL(S.pendingAudioUrl);
  S.pendingAudio = null; S.pendingAudioUrl = ""; S.audioRecovery = false;
}
function manualAudioGo() {
  const text = ((document.getElementById("audio_manual") || {}).value || "").trim();
  if (text.length < 4) return;
  S.say = text; clearPendingAudio(); S.engineStatus = ""; handle(text);
}
async function micCloud() {
  S.live = 1;
  S.micMode = "cloud";
  S.liveSince = Date.now();
  startMicClock();
  S.msg = "";
  S.engineStatus = tr("voice.engineSarvam");
  draw();
  try {
    window.CLOUDREC = startRecording((r, fl) => {
      const l = document.getElementById("lvl"),
        z = document.getElementById("noise");
      if (l) l.style.width = Math.min(100, r * 420) + "%";
      if (z) z.hidden = !(fl > 0.035);
    });
    const { blob, spoke } = await CLOUDREC.done;
    S.pendingAudio = blob;
    S.pendingAudioUrl = URL.createObjectURL(blob);
    S.live = 0;
    S.liveSince = 0;
    S.stopping = false;
    stopMicClock();
    if (!spoke) {
      S.audioRecovery = true; S.scr = "home";
      S.engineStatus = tr("voice.keepAudio");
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
    if (!res.ok || j.ok === false) throw new Error("STT_UNAVAILABLE");
    const transcript = String(j.text || j.transcript || "").trim();
    if (!transcript) throw new Error("STT_UNAVAILABLE");
    S.engineStatus = j.provider === "groq" ? tr("voice.engineGroq") : tr("voice.engineSarvam");
    clearPendingAudio();
    heard = transcript;
    handle(transcript);
  } catch {
    S.live = 0;
    S.liveSince = 0;
    S.stopping = false;
    stopMicClock();
    S.engineStatus = tr("voice.engineNative");
    if (isNativeSpeech()) return micNative();
    else { S.audioRecovery = true; S.scr = "home"; S.engineStatus = tr("voice.keepAudio"); draw(); }
  }
}

if (Cloud.uid()) Cloud.push(D);
