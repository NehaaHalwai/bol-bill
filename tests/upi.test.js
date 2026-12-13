const assert = require("assert");
const { paymentUrl } = require("../src/upi.js");

const url = paymentUrl({ upi: "neha+shop@upi", shop: "Kale & Sons Tailors", amount: 1250 });
const parsed = new URL(url);
assert.equal(parsed.protocol, "upi:");
assert.equal(parsed.host, "pay");
assert.equal(parsed.searchParams.get("pa"), "neha+shop@upi");
assert.equal(parsed.searchParams.get("pn"), "Kale & Sons Tailors");
assert.equal(parsed.searchParams.get("am"), "1250");
assert.equal(parsed.searchParams.get("cu"), "INR");
assert.equal(paymentUrl({ upi: "", shop: "Shop", amount: 0 }), "");
console.log("PASS UPI payment link safely encodes merchant and amount");
