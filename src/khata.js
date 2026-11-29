// Customers, bills, pending amounts (localStorage)
const K = {
  load() {
    try {
      return K.clean(JSON.parse(localStorage.bolbill2));
    } catch (e) {
      return null;
    }
  },
  save(d) {
    localStorage.bolbill2 = JSON.stringify(d);
  },
  seed() {
    return { lang: null, shop: "Meri Dukaan", bills: [] };
  },
};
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
  })),
});
