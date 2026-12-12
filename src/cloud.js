// Accounts + cloud backup with Supabase over plain REST (no SDK, no extra dependency).
const Cloud = (() => {
  const C = (typeof window !== "undefined" && window.BB_SB) || {};
  const on = !!(C.url && C.key),
    SK = "bb_sess",
    JH = { Prefer: "resolution=merge-duplicates,return=minimal" };
  const sess = () => { try { return JSON.parse(localStorage[SK]); } catch (e) { return null; } };
  const uid = () => (sess() || {}).uid || null;
  const setS = (j) => {
    localStorage[SK] = JSON.stringify({
      access: j.access_token, refresh: j.refresh_token,
      exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email,
    });
  };
  async function call(path, o = {}, auth) {
    const h = { apikey: C.key, "Content-Type": "application/json", ...(o.headers || {}) };
    if (auth) {
      await refresh();
      const s = sess();
      if (!s) throw new Error("Pehle login karo");
      h.Authorization = "Bearer " + s.access;
    }
    const r = await fetch(C.url + path, { ...o, headers: h }), t = await r.text();
    let j = null;
    try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && (j.msg || j.error_description || j.message)) || "Server error " + r.status);
    return j;
  }
  async function refresh() {
    const s = sess();
    if (!s || s.exp - Date.now() > 60000) return;
    setS(await call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh }) }));
  }
  let t, latest, pending = false;
  const api = {
    on, uid, state: "",
    email: () => (sess() || {}).email || "",
    async signUp(email, password) {
      const j = await call("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
      if (!j || !j.access_token) throw new Error("Supabase me 'Confirm email' band karo, phir dobara try karo.");
      setS(j);
    },
    async signIn(email, password) {
      setS(await call("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }));
    },
    signOut() { localStorage.removeItem(SK); },
    saveProfile: (p) => call("/rest/v1/profiles", { method: "POST", headers: JH, body: JSON.stringify({ id: uid(), ...p }) }, 1),
    getProfile: () => call(`/rest/v1/profiles?id=eq.${uid()}&select=*`, {}, 1).then((r) => (r && r[0]) || null),
    pull: () => call(`/rest/v1/khata_backup?user_id=eq.${uid()}&select=data`, {}, 1).then((r) => (r && r[0] ? r[0].data : null)),
    push(d) { if (!on || !uid()) return; latest = d; pending = true; clearTimeout(t); t = setTimeout(api.flush, 2000); },
    async flush() {
      if (!pending || !uid()) return;
      try {
        await call("/rest/v1/khata_backup?on_conflict=user_id", { method: "POST", headers: JH,
          body: JSON.stringify({ user_id: uid(), data: latest, updated_at: new Date().toISOString() }) }, 1);
        pending = false; api.state = "ok";
      } catch (e) { api.state = "offline"; }
    },
  };
  if (typeof addEventListener === "function") addEventListener("online", () => api.flush());
  return api;
})();
