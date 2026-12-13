const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

function app(plugin, fetchImpl, online = true) {
  const store = { bolbill2: JSON.stringify({ lang: "hg", shop: "Test Dukaan", bills: [] }), bb_mic_coach: "1" };
  const root = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null };
  let manual = "";
  const win = { BB_SB: {}, CLOUD_STT: false, BBNativeSpeech: plugin, Capacitor: { isNativePlatform: () => true, Plugins: { SpeechRecognition: plugin } } };
  const context = vm.createContext({
    console, Date, Math, JSON, URL, URLSearchParams, Blob, FormData, setTimeout, clearTimeout, setInterval, clearInterval,
    navigator: { onLine: online }, localStorage: store,
    document: { getElementById: (id) => id === "app" ? root : id === "audio_manual" ? { value: manual } : null, createElement: () => ({ click() {} }) },
    window: win,
    location: { reload() {} }, scrollTo() {}, confirm: () => true, prompt: () => null, alert() {}, addEventListener() {},
    fetch: fetchImpl,
  });
  Object.assign(context, win);
  context.window = context;
  for (const file of ["numbers", "deva", "parser", "khata", "cloud", "stats", "stock", "i18n", "upi", "diag", "qrcode", "voice", "app"]) {
    const path = file === "qrcode" ? "/../src/vendor/qrcode.js" : "/../src/" + file + ".js";
    vm.runInContext(fs.readFileSync(__dirname + path, "utf8"), context, { filename: file });
  }
  context.startRecording = () => ({ stop() {}, done: Promise.resolve({ blob: new Blob(["mock audio"], { type: "audio/webm" }), spoke: true }) });
  context.say = () => {};
  return { context, root, setManual: (text) => { manual = text; } };
}

async function main() {
  let starts = 0;
  const plugin = {
    async checkPermissions() { return { speechRecognition: "granted" }; },
    async requestPermissions() { return { speechRecognition: "granted" }; },
    async available() { return { available: true }; },
    async start() { starts++; return { matches: ["Ramesh ka fan repair 2000"] }; },
    async stop() {},
  };
  const onlineFallback = app(plugin, async () => new Response(JSON.stringify({ ok: false, code: "STT_UNAVAILABLE" }), { status: 503 }));
  await vm.runInContext("micCloud()", onlineFallback.context);
  assert.equal(starts, 1, "native speech starts after STT_UNAVAILABLE");
  assert.equal(vm.runInContext("S.pendingAudio", onlineFallback.context), null, "transcript allows recorded audio to be released");
  assert.match(onlineFallback.root.innerHTML, /Confirm|Ramesh/);
  console.log("PASS server unavailable switches to native speech and uses its transcript");

  const noSpeech = { ...plugin, async start() { throw new Error("unavailable"); } };
  const offline = app(noSpeech, async () => { throw new Error("network should not be used offline"); }, false);
  await vm.runInContext("mic()", offline.context);
  assert.equal(vm.runInContext("S.audioRecovery", offline.context), true);
  assert.match(offline.root.innerHTML, /audio-recovery/);
  assert.match(offline.root.innerHTML, /Phone ki voice nahi chali/);
  offline.setManual("Ramesh ka fan repair 2000");
  vm.runInContext("manualAudioGo()", offline.context);
  assert.equal(vm.runInContext("S.audioRecovery", offline.context), false, "manual text entry resolves recovery state");
  assert.match(offline.root.innerHTML, /Confirm|Ramesh/);
  console.log("PASS offline native failure exposes the manual phrase box and accepts typed entry");

  let retained;
  const unavailablePlugin = { ...plugin, async start() { throw new Error("offline"); } };
  const offlineAfterCapture = app(unavailablePlugin, async () => { throw new Error("offline"); });
  offlineAfterCapture.context.startRecording = () => {
    const blob = new Blob(["keep me"]); retained = blob;
    return { stop() {}, done: Promise.resolve({ blob, spoke: true }) };
  };
  await vm.runInContext("micCloud()", offlineAfterCapture.context);
  assert.equal(vm.runInContext("S.pendingAudio", offlineAfterCapture.context), retained);
  assert.match(offlineAfterCapture.root.innerHTML, /Saved recording|audio-recovery/);
  console.log("PASS failed native recognition retains recorded audio for typed recovery");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
