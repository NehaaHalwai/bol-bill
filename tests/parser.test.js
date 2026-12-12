// Run: node tests/parser.test.js   (no dependencies)
const fs = require("fs"),
  vm = require("vm");
const ctx = vm.createContext({});
["numbers", "deva", "parser"].forEach((f) =>
  vm.runInContext(
    fs.readFileSync(__dirname + "/../src/" + f + ".js", "utf8"),
    ctx,
  ),
);
const run = (t) => {
  ctx.__t = t;
  return JSON.parse(JSON.stringify(vm.runInContext("parse(deva(__t))", ctx)));
};
const cases = [
  [
    "Hinglish: labour + material + GST nahi",
    "Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi",
    { name: "Ramesh ji", total: 4700, gst: 0 },
  ],
  [
    "Natural multi-item sentence",
    "Ramesh ko wiring ke paanch hazaar aur pipe ke do hazaar ka bill bana do",
    { name: "Ramesh", total: 7000 },
  ],
  [
    "Partial payment received",
    "Ramesh ji ke ghar wiring ka 3500 material ka 1200 abhi 2000 diye hain",
    { total: 4700, paid: 2000 },
  ],
  [
    "Single amount, fully paid",
    "Patil ji ka nal ka kaam teen hazaar paanch sau mil gaya",
    { name: "Patil ji", total: 3500, paid: -1 },
  ],
  [
    "Tailor: items + advance",
    "Sunita ji ka blouse silai 600 aur astar 250, 400 mile",
    { name: "Sunita ji", total: 850, paid: 400 },
  ],
  [
    "Pending entry",
    "Patil Electronics ke 8000 baaki hai",
    { name: "Patil Electronics", total: 8000, paid: 0 },
  ],
  [
    "GST 18%",
    "Sharma ji ke ghar wiring three thousand five hundred GST 18",
    { total: 4130, gst: 18 },
  ],
  [
    "Tailor advance is a payment, not an item",
    "Sunita madam ka blouse stitching teen sau rupaye advance sau",
    { name: "Sunita madam", total: 300, paid: 100 },
  ],
  [
    "Saade amount with GST",
    "Ganesh ka geyser change kiya saade teen hazaar 18 percent GST",
    { name: "Ganesh", total: 4130, gst: 18 },
  ],
  [
    "Quantity multiplied by unit price",
    "Ramesh ke ghar 2 fan lagaye 1200 each",
    { name: "Ramesh", total: 2400 },
  ],
  [
    "Half of stated total paid",
    "Vijay ka plumbing teen hazaar total aadha de diya",
    { name: "Vijay", total: 3000, paid: 1500 },
  ],
  [
    "Hindi tens pachaas and pachees",
    "Mohan ka repair pachaas rupaye aur pachees rupaye",
    { name: "Mohan", total: 75 },
  ],
  [
    "Madam honorific without a possessive particle",
    "Sunita madam blouse stitching teen sau rupaye advance sau",
    { name: "Sunita", total: 300, paid: 100 },
  ],
  [
    "Quantity x unit rate with each",
    "Ramesh ke ghar fan 2 x 1200 each",
    { name: "Ramesh", job: "Fan", total: 2400 },
  ],
  [
    "Quantity without a rate does not become a charge",
    "Ramesh ke ghar 2 fan lagaye",
    { name: "Ramesh", total: 0 },
  ],
  [
    "Half-numbers (saade/dedh)",
    "Verma ji ke ghar geyser saade teen hazaar dedh hazaar",
    { total: 5000 },
  ],
  [
    "Hindi (Devanagari) labour/material",
    "रमेश जी के घर वायरिंग लेबर 3500 मटेरियल 1200 जीएसटी नहीं",
    { name: "Ramesh ji", total: 4700 },
  ],
  [
    "Hindi natural multi-item",
    "रमेश को वायरिंग के पांच हजार और पाइप के दो हजार का बिल बना दो",
    { name: "Ramesh", total: 7000 },
  ],
  [
    "Hindi number words",
    "रमेश जी के घर वायरिंग लेबर तीन हजार पाँच सौ",
    { total: 3500 },
  ],
  [
    "Flow-style punctuation",
    "Ramesh ji ke ghar wiring, labour: ₹3,500, material ₹1,200, GST nahi.",
    { total: 4700 },
  ],
  ["Garbage input is rejected", "hello how are you", { total: 0 }],
];
let pass = 0;
for (const [name, text, want] of cases) {
  const got = run(text);
  const bad = Object.keys(want).filter((k) => got[k] !== want[k]);
  if (!bad.length) {
    pass++;
    console.log("PASS", name);
  } else
    console.log(
      "FAIL",
      name,
      "→",
      JSON.stringify(got),
      "expected",
      JSON.stringify(want),
    );
}
const x = run("O'Brien <img src=x onerror=alert(1)> ke ghar wiring 500");
const safe = !/[<>"]/.test(x.name || "") && !/[<>"]/.test(x.job);
console.log(safe ? "PASS" : "FAIL", "Injection characters are stripped");
if (safe) pass++;
console.log(`\n${pass}/${cases.length + 1} passed`);
process.exit(pass == cases.length + 1 ? 0 : 1);
