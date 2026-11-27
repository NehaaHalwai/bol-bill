// Rule-based bill parser (no external AI). "Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi"
const cap = (s) =>
  s
    .split(" ")
    .map((w) => (w == "ji" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
function parse(raw) {
  const t = normNums(
    raw
      .toLowerCase()
      .replace(/[,₹]/g, "")
      .replace(/[:;!?"]|\.(?!\d)/g, " ")
      .trim(),
  );
  const n = (r) => {
    const m = t.match(r);
    return m ? +m[1] : null;
  };
  let labour = n(/labou?r\s*(\d+)/),
    material = n(/material\s*(\d+)/);
  const nums = (t.match(/\d+/g) || []).map(Number);
  if (labour == null && material == null && nums.length) labour = nums[0];
  const nm =
    t.match(/^(.+?)\s+(?:ke ghar|ke yahan|ke|ko|ka|ki|chi|cha|che)\s+/) ||
    t.match(/^([a-z]+\s+ji)\s+/);
  const name = nm ? cap(nm[1]) : null;
  let job =
    t
      .replace(nm ? nm[0] : "", "")
      .split(/labou?r|material|\d/)[0]
      .replace(/gst.*/, "")
      .trim() ||
    "kaam"
      .replace(/(\s+(ke|ka|ki|ko|ne|me|mein|se|hai|rupaye|rupay))+$/, "")
      .trim() ||
    "kaam";
  job =
    job
      .replace(/(\s+(ke|ka|ki|ko|ne|me|mein|se|hai|rupaye|rupay))+$/, "")
      .trim() || "kaam";
  const gst = /gst nahi|no gst/.test(t) ? 0 : /gst|\b18\s*%/.test(t) ? 18 : 0;
  const part = n(/aadha\D*(\d+)/);
  const paid = /nahi mila|baaki/.test(t)
    ? 0
    : part != null
      ? part
      : /mil gaya|mila|paid/.test(t)
        ? -1
        : null;
  const sub = (labour || 0) + (material || 0);
  return {
    name,
    job,
    labour: labour || 0,
    material: material || 0,
    gst,
    paid,
    total: Math.round(sub * (1 + gst / 100)),
  };
}
