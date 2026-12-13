// Customers, bills, pending amounts (localStorage). Each signed-in account has its own key.
const KEY = () => (typeof Cloud !== "undefined" && Cloud.uid() ? "bolbill2:" + Cloud.uid() : "bolbill2");
const FILES = () => (typeof Cloud !== "undefined" && Cloud.uid()
  ? [`khata-${Cloud.uid()}.json`, `khata-${Cloud.uid()}.bak.json`] : ["khata.json", "khata.bak.json"]);
const K = {
  load() {
    try {
      return K.clean(JSON.parse(localStorage[KEY()]));
    } catch (e) {
      return null;
    }
  },
  save(d) {
    localStorage[KEY()] = JSON.stringify(d);
    backup();
    if (typeof Cloud !== "undefined") Cloud.push(d);
  },
  seed() {
    return { lang: null, shop: "Meri Dukaan", bills: [], items: [], moves: [] };
  },
};
// Android: keep two copies of the data in app files, restore if WebView storage is lost.
const fsp = () => globalThis.Capacitor?.Plugins?.Filesystem;
const opt = (path) => ({ path, directory: "DATA", encoding: "utf8" });
const had = typeof localStorage === "object" && !!localStorage[KEY()];
let queue = (async () => {
  if (had || !fsp()) return;
  for (const f of FILES()) {
    try {
      const { data } = await fsp().readFile(opt(f));
      JSON.parse(data);
      localStorage[KEY()] = data;
      location.reload();
      return new Promise(() => {}); // block writes until reload
    } catch (e) {}
  }
})();
function backup() {
  if (!fsp()) return;
  const files = FILES(), data = localStorage[KEY()];
  queue = queue.then(async () => {
    for (const f of files)
      await fsp().writeFile({ ...opt(f), data });
  }).catch((e) => console.error("backup failed", e));
}

function lev(a, b) {
  const m = [];
  for (let i = 0; i <= a.length; i++) m[i] = [i];
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(
        m[i - 1][j] + 1,
        m[i][j - 1] + 1,
        m[i - 1][j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1),
      );
  return m[a.length][b.length];
}

// Sanitise anything loaded from storage or a restored backup (prevents HTML/script injection).
K.clean = (d) => ({
  lang: ["hi", "mr", "hg", "en"].includes(d.lang) ? d.lang : null,
  shop: clean(d.shop) || "Meri Dukaan",
  owner: clean(d.owner), trade: clean(d.trade), upi: clean(d.upi),
  phone: String(d.phone || "").replace(/\D/g, "").slice(0, 13),
  qrImage: typeof d.qrImage === "string" && d.qrImage.length <= 524288 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(d.qrImage) ? d.qrImage : "",
  items: (Array.isArray(d.items) ? d.items : []).filter((i) => i && typeof i === "object").map((i) => ({
    id: clean(i.id).slice(0, 80), name: clean(i.name).slice(0, 120), unit: clean(i.unit).slice(0, 24) || "piece",
    low: Number.isFinite(+i.low) && +i.low >= 0 ? Math.min(+i.low, 100000000) : 0,
  })).filter((i) => i.id && i.name),
  moves: (Array.isArray(d.moves) ? d.moves : []).filter((m) => m && typeof m === "object").map((m) => ({
    id: clean(m.id).slice(0, 80), item: clean(m.item).slice(0, 80), type: ["buy", "sell", "adjust"].includes(m.type) ? m.type : "",
    qty: Number.isFinite(+m.qty) ? Math.max(-100000000, Math.min(+m.qty, 100000000)) : 0,
    rate: Number.isFinite(+m.rate) ? Math.max(0, Math.min(+m.rate, 100000000000)) : 0,
    ts: Number.isFinite(+m.ts) && +m.ts > 0 ? +m.ts : Date.now(), customer: clean(m.customer).slice(0, 120), bill: clean(m.bill).slice(0, 80),
  })).filter((m) => m.id && m.item && m.type),
  bills: (Array.isArray(d.bills) ? d.bills : []).map((b) => ({
    no: +b.no || 0,
    name: clean(b.name) || "Grahak",
    phone: String(b.phone || "")
      .replace(/\D/g, "")
      .slice(0, 13),
    job: clean(b.job),
    items: Array.isArray(b.items)
      ? b.items.map((i) => ({ n: clean(i.n), a: Math.max(0, +i.a || 0) }))
      : undefined,
    labour: b.labour,
    material: b.material,
    gst: +b.gst || 0,
    total: Math.max(0, +b.total || 0),
    paid: Math.max(0, +b.paid || 0),
    ts: +b.ts || Date.now(),
    date: clean(b.date),
    cancelled: !!b.cancelled,
    cancelledAt: +b.cancelledAt || undefined,
    pays: Array.isArray(b.pays) ? b.pays.map((p) => ({ a: Math.max(0, +p.a || 0), ts: +p.ts || Date.now() })) : undefined,
  })),
});
