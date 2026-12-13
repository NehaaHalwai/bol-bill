const assert = require("assert");
const Stock = require("../src/stock.js");

const items = [
  { id: "laptop", name: "laptop", unit: "piece", low: 2 },
  { id: "wire", name: "Wire", unit: "m", low: 1 },
];
const moves = [
  { id: "b1", item: "laptop", type: "buy", qty: 10, rate: 100, ts: 1000 },
  { id: "b2", item: "laptop", type: "buy", qty: 10, rate: 200, ts: 2000 },
  { id: "s1", item: "laptop", type: "sell", qty: 4, rate: 300, ts: 3000, customer: "Ramesh" },
  { id: "a1", item: "wire", type: "adjust", qty: 3, rate: 0, ts: 4000 },
];

assert.equal(Stock.stockLeft(items[0], moves), 16, "stock includes buys, sells and adjustments");
assert.deepEqual(Stock.lowStock(items, moves).map(x => x.id), [], "items above threshold are not low");
assert.equal(Stock.averageCost(items[0], moves), 150, "buy cost is weighted by purchased quantity");
assert.equal(Stock.profit("all", moves, items, 5000), 600, "profit uses weighted average cost");
assert.equal(Stock.valueInStock(items, moves), 2400, "stock value uses remaining quantity and average cost");
assert.equal(Stock.bestSellers("all", moves, items, 5000)[0].qty, 4);
assert.equal(Stock.salesByDay(moves, 7, 5000).length, 7);
assert.equal(Stock.profitByDay(moves, 7, 5000).length, 7, "profit chart returns one point per day");
assert.equal(Stock.salesByDay(moves, 7, 5000, "laptop").reduce((a,b)=>a+b,0), 1200, "item sales series can be charted separately");
assert.equal(Stock.salesByWeekday(moves, 5000).length, 7, "advisor can compare sales by weekday");
assert.equal(Stock.canSell(items[0], moves, 17).ok, false, "overselling is explicitly rejected pending confirmation");
assert.equal(Stock.canSell(items[0], moves, 17).shortage, 1);
assert.equal(Stock.stockLeft(items[0], moves), 16, "check never mutates stock");
assert.equal(Stock.parseCommand("10 laptop kharide 40000 each", items).rate, 40000);
assert.equal(Stock.parseCommand("10 laptop kharide 40000 each", items).qty, 10);
assert.equal(Stock.parseCommand("2 laptop becha Ramesh ko 45000", items).customer, "Ramesh");
assert.equal(Stock.parseCommand("kitne laptop bache", items).intent, "stock");
assert.equal(Stock.parseCommand("sabse zyada kya bika", items).intent, "bestSellers");
assert.equal(Stock.parseCommand("kya khatam ho raha hai", items).intent, "lowStock");
assert.equal(Stock.parseCommand("4 laptop kharide", items).missing.includes("rate"), true, "missing rate is never invented");
assert.equal(Stock.parseCommand("laptop becha 45000", items).missing.includes("qty"), true, "missing quantity is never invented");
assert.equal(Stock.parseCommand("laptop kharide", items).missing.includes("rate"), true, "missing purchase details stay missing");
assert.equal(Stock.starterItems("Plumber").some(x => x.name === "PVC pipe"), true, "trade starter items are available");
const historical = [
  { item: "laptop", type: "buy", qty: 10, rate: 100, ts: 100 },
  { item: "laptop", type: "sell", qty: 2, rate: 300, ts: 200 },
  { item: "laptop", type: "buy", qty: 10, rate: 200, ts: 300 },
];
assert.equal(Stock.profit("all", historical, items, 500), 400, "sale profit uses the weighted buy cost at sale time");
console.log("stock tests passed");
