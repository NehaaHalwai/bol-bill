// Spoken Hindi/Marathi/English number words (+ digits) -> one number. "12 sau" = 1200, "dedh hazaar" = 1500
const W = {
  ek: 1,
  one: 1,
  two: 2,
  don: 2,
  teen: 3,
  tin: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  pach: 5,
  paach: 5,
  five: 5,
  chhe: 6,
  cheh: 6,
  saha: 6,
  saat: 7,
  aath: 8,
  ath: 8,
  aat: 8,
  nau: 9,
  das: 10,
  ten: 10,
  pandrah: 15,
  pandra: 15,
  bees: 20,
  pachis: 25,
  tees: 30,
  chalis: 40,
  pachas: 50,
  saath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
};
const BIG = [
  "sau",
  "hazaar",
  "hajar",
  "thousand",
  "hundred",
  "dedh",
  "dhai",
  "saade",
];
const isD = (w) => /^\d+$/.test(w);
function normNums(t) {
  const tk = t.split(/\s+/),
    out = [];
  let i = 0;
  const isN = (w) =>
    Object.prototype.hasOwnProperty.call(W, w) || BIG.includes(w) || isD(w);
  while (i < tk.length) {
    if (!isN(tk[i])) {
      out.push(tk[i++]);
      continue;
    }
    let tot = 0,
      cur = 0,
      half = false;
    while (i < tk.length && isN(tk[i])) {
      const w = tk[i++];
      if (w == "dedh") cur = 1.5;
      else if (w == "dhai") cur = 2.5;
      else if (w == "saade") half = true;
      else if (isD(w)) {
        cur += +w + (half ? 0.5 : 0);
        half = false;
      } else if (Object.prototype.hasOwnProperty.call(W, w)) {
        cur += W[w] + (half ? 0.5 : 0);
        half = false;
      } else if (w == "sau" || w == "hundred") cur = (cur || 1) * 100;
      else {
        tot += (cur || 1) * 1000;
        cur = 0;
      }
    }
    out.push(String(Math.round(tot + cur)));
  }
  return out.join(" ");
}
