// Web Speech API wrappers (Chrome/Edge). Needs internet + mic permission; no API keys.
const LC = { hi: "hi-IN", mr: "mr-IN", en: "hi-IN" };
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
  const p = lang == "mr" ? "mr" : "hi";
  u.lang = LC[lang == "en" ? "hi" : lang] || "hi-IN";
  const v = pick(p) || pick("hi");
  if (v) u.voice = v;
  u.rate = 0.93;
  u.pitch = 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
