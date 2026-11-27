// Customers, bills, pending amounts (localStorage)
const K = {
  load() {
    try {
      return JSON.parse(localStorage.bolbill2);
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
