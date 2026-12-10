// Records ONE utterance with browser noise suppression and simple voice-activity detection:
// stops only when the user taps stop, or after 60 s.
function startRecording(onLevel) {
  let stopFn = () => {};
  const done = (async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        noiseSuppression: true,
        echoCancellation: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
      (m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m),
    );
    const rec = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined,
      ),
      chunks = [];
    const ac = new (window.AudioContext || window.webkitAudioContext)(),
      an = ac.createAnalyser();
    an.fftSize = 1024;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize),
      t0 = Date.now();
    let floor = null,
      spoke = false,
      lastVoice = 0,
      timer;
    const stop = () => {
      clearInterval(timer);
      if (rec.state != "inactive") rec.stop();
    };
    stopFn = stop;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const finished = new Promise((res) => {
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        ac.close();
        res({
          blob: new Blob(chunks, { type: rec.mimeType || "audio/webm" }),
          spoke,
        });
      };
    });
    timer = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let s = 0;
      for (const v of buf) {
        const d = (v - 128) / 128;
        s += d * d;
      }
      const rms = Math.sqrt(s / buf.length),
        now = Date.now() - t0;
      if (now < 500) floor = floor == null ? rms : Math.min(floor, rms);
      else if (rms > Math.max((floor || 0) * 3, 0.02)) {
        spoke = true;
        lastVoice = now;
      }
      onLevel && onLevel(rms, floor || 0);
      // Pauses are allowed: only the user (or the limit) stops recording.
      if (now > (window.BB_MAX_REC_MS || 60000)) stop();
    }, 50);
    rec.start();
    return finished;
  })();
  return { stop: () => stopFn(), done };
}
// Is the cloud speech service (Sarvam Saaras) configured on this server?
window.CLOUD_STT = false;
if (typeof fetch === "function")
  fetch((window.BB_API || "") + "/api/health")
    .then((r) => r.json())
    .then((j) => {
      window.CLOUD_STT = !!j.stt;
      if (typeof draw == "function") draw();
    })
    .catch(() => {});
