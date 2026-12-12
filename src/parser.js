// Rule-based multi-item bill parser (no external AI).
// "Ramesh ko wiring ke paanch hazaar aur pipe ke do hazaar ka bill bana do"
// "Ramesh ji ke ghar wiring labour 3500 material 1200 abhi 2000 diye hain"
const clean = (s) =>
  String(s == null ? "" : s)
    .replace(/[<>"`\\]/g, "")
    .replace(/\$\{/g, "")
    .replace(/'/g, "’")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
const esc = (s) =>
  String(s == null ? "" : s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const cap = (s) =>
  s
    .split(" ")
    .map((w) => (w == "ji" || !w ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
const FILL = new Set([
  "ke",
  "ka",
  "ki",
  "ko",
  "ne",
  "me",
  "mein",
  "se",
  "hai",
  "hain",
  "rupaye",
  "rupay",
  "rs",
  "liye",
  "aur",
  "and",
  "bill",
  "ghar",
  "yahan",
  "kaam",
  "abhi",
  "ab",
  ",",
]);
const GSTS = [0, 5, 12, 18, 28];
function label(words) {
  const kind = words.find((x) => /^(labou?r|material)$/.test(x));
  const base = words
    .filter((x) => !FILL.has(x) && !/^(labou?r|material)$/.test(x))
    .join(" ");
  if (kind && base)
    return cap(base) + " (" + (kind[0] == "m" ? "material" : "labour") + ")";
  if (kind) return kind[0] == "m" ? "Material" : "Labour";
  return base ? cap(base) : "Kaam";
}
function parse(raw) {
  let t = normNums(
    raw
      .toLowerCase()
      .replace(/₹/g, "")
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/,/g, " , ")
      .replace(/[:;!?"।]|\.(?!\d)/g, " ")
      .trim(),
  );
  t = t.replace(
    /\b(?:bill?\s+)?(?:bana\s*do|banao|bana\s*dijiye|bana\s*dena)\b/g,
    " ",
  );
  let gst = 0;
  if (!/gst\s+nahi|no gst|bina gst/.test(t)) {
    const m = t.match(/gst\s*(\d+)|(\d+)\s*(?:%|percent)/);
    if (m || /\bgst\b/.test(t)) {
      const g = +((m && (m[1] || m[2])) || 18);
      gst = GSTS.includes(g) ? g : 18;
    }
  }
  t = t
    .replace(/gst\s+nahi|no gst|bina gst/g, " ")
    .replace(/gst\s*\d*\s*(?:%|percent)?/g, " ")
    .replace(/\b\d+\s*(?:%|percent)/g, " ");
  const count = (t.match(/\d+/g) || []).length;
  let paid = null;
  if (/nahi mila|baaki|baki/.test(t)) paid = 0;
  const ad = t.match(/aadha\D*(\d+)/),
    rc = t.match(
      /(\d+)\s*(?:rupaye\s+)?(?:de\s+diye|de\s+diya|diye|diya|mile|mila|received|paid)\b/,
    );
  if (ad) {
    paid = +ad[1];
    t = t.replace(ad[0], " ");
  } else if (rc && count > 1 && paid == null) {
    paid = +rc[1];
    t = t.replace(rc[0], " ");
  } else if (
    paid == null &&
    /mil\s+gaya|mil\s+gaye|\bmila\b|\bpaid\b|\bdiye\b/.test(t)
  )
    paid = -1;
  const nm =
    t.match(/^\s*(.+?)\s+(?:ke ghar|ke yahan|ke|ko|ka|ki|chi|cha|che)\s+/) ||
    t.match(/^\s*([a-z]+\s+ji)\s+/);
  const name = nm ? clean(cap(nm[1])) : null;
  const rest = nm ? t.slice(nm[0].length) : t;
  const items = [];
  let buf = [];
  for (const w of rest.split(/\s+/).filter(Boolean)) {
    if (/^\d+$/.test(w)) {
      items.push({ n: clean(label(buf)) || "Kaam", a: +w });
      buf = [];
    } else buf.push(w);
  }
  // A spoken "total" is a check, not another item.
  let said = null, work = null;
  const ti = items.findIndex((i) => /\btotal\b/i.test(i.n));
  if (ti >= 0 && items.length > 1) said = items.splice(ti, 1)[0].a;
  for (const i of items) {
    const m = i.n.match(/^(.+?)(?:\s+kiya)?\s+\(labour\)$/i);
    if (m) { work = m[1]; i.n = "Labour"; }
  }
  const sum = items.reduce((s, i) => s + i.a, 0);
  return {
    name,
    job: work || items.map((i) => i.n).join(", ") || "kaam",
    mismatch: said !== null && said !== sum ? said : null,
    items,
    gst,
    paid,
    total: Math.round(sum * (1 + gst / 100)),
  };
}
