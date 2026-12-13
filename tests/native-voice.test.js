const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

async function run() {
  let asked = 0, request = null;
  const plugin = {
    async checkPermissions() { return { speechRecognition: "prompt" }; },
    async requestPermissions() { asked++; return { speechRecognition: "granted" }; },
    async available() { return { available: true }; },
    async start(options) { request = options; return { matches: ["Ramesh ke ghar fan repair 2000"] }; },
  };
  const context = vm.createContext({ window: { Capacitor: { isNativePlatform: () => true, Plugins: { SpeechRecognition: plugin } } }, speechSynthesis: null, console });
  vm.runInContext(fs.readFileSync(__dirname + "/../src/voice.js", "utf8"), context);
  assert.equal(await vm.runInContext("listenNative('mr')", context), "Ramesh ke ghar fan repair 2000");
  assert.equal(asked, 1, "first use requests native speech permission");
  assert.equal(request.language, "mr-IN");
  assert.equal(request.popup, false);
  const manifest = fs.readFileSync(__dirname + "/../android/app/src/main/AndroidManifest.xml", "utf8");
  assert.match(manifest, /android\.speech\.RecognitionService/);
  assert.match(manifest, /android\.permission\.RECORD_AUDIO/);
  assert.equal(require("../package.json").dependencies["@capacitor-community/speech-recognition"], "8.0.0");
  console.log("PASS native speech requests permission on first use and returns the transcript");

  plugin.start = async () => ({ matches: [] });
  await assert.rejects(vm.runInContext("listenNative('hi')", context), /no-speech/);
  console.log("PASS native speech empty result is recoverable");
}
run().catch((e) => { console.error(e); process.exitCode = 1; });
