(function (root) {
  const dayStart = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dateTime = (value) => {
    const n = typeof value === "number" ? value : Date.parse(value);
    return Number.isFinite(n) ? n : 0;
  };
  const active = (bills) => (Array.isArray(bills) ? bills : []).filter((bill) => !bill.cancelled);
  const startOfWeek = (date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start.getTime();
  };
  const earnedSince = (bills, start, now) =>
    active(bills).reduce((sum, bill) => {
      const pays = Array.isArray(bill.pays) && bill.pays.length
        ? bill.pays
        : Number(bill.paid) > 0 ? [{ a: bill.paid, ts: bill.ts }] : [];
      return sum + pays.reduce((earned, payment) => {
        const ts = dateTime(payment.ts) || dateTime(bill.ts);
        return ts >= start && ts <= now ? earned + Math.max(0, Number(payment.a) || 0) : earned;
      }, 0);
    }, 0);
  const Stats = {
    earnedToday(bills, now = Date.now()) {
      return earnedSince(bills, dayStart(new Date(now)), now);
    },
    earnedWeek(bills, now = Date.now()) {
      return earnedSince(bills, startOfWeek(new Date(now)), now);
    },
    earnedMonth(bills, now = Date.now()) {
      const date = new Date(now);
      return earnedSince(bills, new Date(date.getFullYear(), date.getMonth(), 1).getTime(), now);
    },
    pendingTotal(bills) {
      return active(bills).reduce((sum, bill) => sum + Math.max(0, (Number(bill.total) || 0) - (Number(bill.paid) || 0)), 0);
    },
    owers(bills) {
      const totals = new Map();
      for (const bill of active(bills)) {
        const amount = Math.max(0, (Number(bill.total) || 0) - (Number(bill.paid) || 0));
        if (amount) totals.set(bill.name || "Grahak", (totals.get(bill.name || "Grahak") || 0) + amount);
      }
      return [...totals].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
    },
    billedToday(bills, now = Date.now()) {
      const start = dayStart(new Date(now));
      return active(bills).reduce((sum, bill) => {
        const ts = dateTime(bill.ts);
        return ts >= start && ts <= now ? sum + (Number(bill.total) || 0) : sum;
      }, 0);
    },
  };
  root.Stats = Stats;
  if (typeof module !== "undefined" && module.exports) module.exports = Stats;
})(typeof globalThis !== "undefined" ? globalThis : this);
