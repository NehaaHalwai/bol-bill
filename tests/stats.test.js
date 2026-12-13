const assert = require("assert");
const Stats = require("../src/stats.js");

const now = new Date(2026, 11, 13, 12, 30).getTime();
const at = (day, hour = 9) => new Date(2026, 11, day, hour).getTime();
const bills = [
  { name: "Ravi", total: 900, paid: 200, ts: at(13), pays: [{ a: 120, ts: at(13, 8) }, { a: 80, ts: at(13, 11) }] },
  { name: "Asha", total: 1200, paid: 500, ts: at(12), pays: [{ a: 200, ts: at(13, 7) }, { a: 300, ts: at(12) }] },
  { name: "Mina", total: 700, paid: 150, ts: at(8), pays: [{ a: 150, ts: at(9) }] },
  { name: "Old fallback", total: 400, paid: 100, ts: at(13) },
  { name: "Cancelled", total: 5000, paid: 4500, ts: at(13), cancelled: true, pays: [{ a: 4500, ts: at(13) }] },
];

assert.equal(Stats.earnedToday(bills, now), 500, "today sums dated payments and bill-date fallback, excluding cancelled bills");
assert.equal(Stats.earnedWeek(bills, now), 950, "week starts at local Monday midnight");
assert.equal(Stats.earnedMonth(bills, now), 950, "month starts at local midnight on day one");
assert.equal(Stats.pendingTotal(bills), 2250);
assert.deepEqual(JSON.parse(JSON.stringify(Stats.owers(bills))), [
  { name: "Asha", amount: 700 },
  { name: "Ravi", amount: 700 },
  { name: "Mina", amount: 550 },
  { name: "Old fallback", amount: 300 },
].sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name)));
assert.equal(Stats.billedToday(bills, now), 1300, "today billed excludes cancelled bills");
assert.equal(Stats.earnedToday([], now), 0);
assert.equal(Stats.earned(bills, "today", now), 500);
assert.equal(Stats.earned(bills, "week", now), 950);
assert.equal(Stats.earned(bills, "month", now), 950);
assert.equal(Stats.pending(bills, "today", now), 1000, "today's pending is from bills created today");
assert.equal(Stats.pending(bills, "week", now), 2250, "weekly pending is from bills created since Monday");
assert.deepEqual(JSON.parse(JSON.stringify(Stats.dailyReceived(bills, now))), [0, 0, 150, 0, 0, 300, 500]);
console.log("PASS local-day stats, fallback payments, sorting and cancellation exclusions");
