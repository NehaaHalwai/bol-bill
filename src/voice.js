// Web Speech API wrappers (Chrome/Edge). Needs internet + mic permission; no API keys.
const LC = { hi: "hi-IN", mr: "mr-IN", hg: "hi-IN", en: "en-IN" };
let REC,
  VO = [];
function loadV() {
  VO = speechSynthesis.getVoices();
}
if (window.speechSynthesis) {
  loadV();
  speechSynthesis.onvoiceschanged = loadV;
}
function stopListen() {
  try {
    REC && REC.stop();
  } catch (e) {}
}
// Continuous: keeps collecting the whole sentence; onEnd fires once when recognition stops.
function listen(lang, onText, onErr, onEnd, force) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) {
    onErr("nosupport");
    return;
  }
  const r = new R();
  r.lang = force || LC[lang] || "hi-IN";
  r.continuous = true;
  r.interimResults = true;
  r.maxAlternatives = 1;
  let got = false,
    done = false;
  r.onresult = (e) => {
    got = true;
    let s = "";
    for (let i = 0; i < e.results.length; i++)
      s += e.results[i][0].transcript + " ";
    onText(s.trim());
  };
  r.onerror = (e) => {
    if (e.error == "no-speech" || e.error == "aborted") return;
    done = true;
    if (e.error == "language-not-supported" && r.lang != "hi-IN")
      return listen(lang, onText, onErr, onEnd, "hi-IN");
    onErr(e.error);
  };
  r.onend = () => {
    if (done) return;
    done = true;
    got ? onEnd() : onErr("no-speech");
  };
  REC = r;
  try {
    r.start();
  } catch (e) {
    onErr("busy");
  }
}
// Pick the most natural installed voice (Edge "Natural"/"Online" > Google > any).
function pick(p) {
  const m = VO.filter((v) =>
    v.lang.replace("_", "-").toLowerCase().startsWith(p),
  );
  return (
    m.find((v) => /natural|online/i.test(v.name)) ||
    m.find((v) => /google/i.test(v.name)) ||
    m[0]
  );
}
function say(t, lang) {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t);
  const p = lang == "mr" ? "mr" : lang == "en" ? "en" : "hi";
  u.lang = LC[lang == "hg" ? "hi" : lang] || "hi-IN";
  const v = pick(p) || pick("hi");
  if (v) u.voice = v;
  u.rate = 0.93;
  u.pitch = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// Capacitor 8 device recognizer. Permissions are requested on first use only;
// callers retain their audio/transcript state when the system service fails.
async function listenNative(lang) {
  const plugin = window.BBNativeSpeech || window.Capacitor?.Plugins?.SpeechRecognition;
  if (!plugin) throw new Error("native-speech-unavailable");
  if (plugin.checkPermissions && plugin.requestPermissions) {
    let permissions = await plugin.checkPermissions();
    if (permissions.speechRecognition !== "granted")
      permissions = await plugin.requestPermissions();
    if (permissions.speechRecognition !== "granted") throw new Error("native-speech-permission-denied");
  }
  const { available } = await plugin.available();
  if (!available) throw new Error("native-speech-unavailable");
  const result = await plugin.start({ language: LC[lang] || "hi-IN", maxResults: 1, popup: false, partialResults: false });
  const text = (result.matches || []).find((value) => typeof value === "string" && value.trim());
  if (!text) throw new Error("native-speech-no-speech");
  return text.trim();
}

// Live mic level + ambient-noise estimate (browser noise suppression ON). Used to warn the user in noisy shops.
let MET;
async function startMeter(onLvl) {
  try {
    const st = await navigator.mediaDevices.getUserMedia({
      audio: {
        noiseSuppression: true,
        echoCancellation: true,
        autoGainControl: true,
      },
    });
    const ac = new (window.AudioContext || window.webkitAudioContext)(),
      an = ac.createAnalyser();
    an.fftSize = 1024;
    ac.createMediaStreamSource(st).connect(an);
    const buf = new Uint8Array(an.fftSize),
      hist = [];
    let raf;
    const tick = () => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) {
        const d = (v - 128) / 128;
        sum += d * d;
      }
      hist.push(Math.sqrt(sum / buf.length));
      if (hist.length > 90) hist.shift();
      const sorted = [...hist].sort((a, b) => a - b);
      onLvl(
        hist[hist.length - 1],
        sorted[Math.floor(sorted.length * 0.2)] || 0,
      );
      raf = requestAnimationFrame(tick);
    };
    tick();
    MET = () => {
      cancelAnimationFrame(raf);
      st.getTracks().forEach((t) => t.stop());
      ac.close();
    };
  } catch (e) {}
}
function stopMeter() {
  if (MET) {
    MET();
    MET = null;
  }
}
