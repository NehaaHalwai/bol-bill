(function (root) {
  function paymentUrl({ upi, shop, amount } = {}) {
    if (!String(upi || "").trim()) return "";
    const params = new URLSearchParams({
      pa: String(upi).trim(),
      pn: String(shop || "Bol-Bill").trim(),
      am: String(Math.max(0, Math.round(Number(amount) || 0))),
      cu: "INR",
    });
    return "upi://pay?" + params.toString();
  }
  const UPI = { paymentUrl };
  root.UPI = UPI;
  if (typeof module !== "undefined" && module.exports) module.exports = UPI;
})(typeof globalThis !== "undefined" ? globalThis : this);
