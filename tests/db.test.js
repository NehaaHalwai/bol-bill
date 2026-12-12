// Run: npm install && node tests/db.test.js   (uses sql.js = SQLite compiled to WASM, same SQL as the phone)
const assert = require("assert"),
  initSqlJs = require("sql.js");
const { migrate } = require("../src/db/schema.js"),
  { Repo } = require("../src/db/repo.js");
async function openDb(bytes) {
  const SQL = await initSqlJs(),
    d = bytes ? new SQL.Database(bytes) : new SQL.Database();
  d.run("PRAGMA foreign_keys=ON");
  return {
    raw: d,
    run: async (s, p = []) => {
      d.run(s, p);
      return { changes: d.getRowsModified() };
    },
    all: async (s, p = []) => {
      const st = d.prepare(s);
      st.bind(p);
      const o = [];
      while (st.step()) o.push(st.getAsObject());
      st.free();
      return o;
    },
  };
}
const R = (r) => r * 100; // rupees -> paise
let pass = 0,
  fail = 0;
async function t(name, fn) {
  try {
    await fn();
    pass++;
    console.log("PASS", name);
  } catch (e) {
    fail++;
    console.log("FAIL", name, "->", e.message);
  }
}
const rejects = async (p, msg) => {
  try {
    await p;
  } catch (e) {
    return assert.match(e.message, msg);
  }
  assert.fail("expected an error matching " + msg);
};
async function fresh() {
  const db = await openDb();
  await migrate(db);
  const biz = await Repo.createBusiness(db, { name: "Test Dukaan" }),
    repo = new Repo(db, biz);
  const cust = await repo.createCustomer({ name: "Ramesh ji" });
  return { db, repo, cust };
}
const wiring = [
  { description: "Wiring", type: "labour", unitPrice: R(3500) },
  { description: "Material", type: "material", unitPrice: R(1200) },
];
(async () => {
  await t("migration creates schema and is idempotent", async () => {
    const db = await openDb();
    assert.equal(await migrate(db), 1);
    assert.equal(await migrate(db), 1);
  });
  await t("labour 3500 + material 1200, no GST = 4700", async () => {
    const { repo, cust } = await fresh();
    const b = await repo.getBill(
      await repo.createBill({
        customerId: cust,
        items: wiring,
        taxMode: "none",
      }),
    );
    assert.equal(b.total_amount, R(4700));
    assert.equal(b.status, "unpaid");
    assert.equal(b.items.length, 2);
    assert.equal(b.bill_number, "B-0001");
  });
  await t("explicit GST 18% = 5546", async () => {
    const { repo, cust } = await fresh();
    const b = await repo.getBill(
      await repo.createBill({
        customerId: cust,
        items: wiring,
        taxMode: "gst",
        taxRate: 18,
      }),
    );
    assert.equal(b.total_amount, R(5546));
    assert.equal(b.tax_amount, R(846));
  });
  await t("missing tax treatment is rejected (no silent GST)", async () => {
    const { repo, cust } = await fresh();
    await rejects(
      repo.createBill({ customerId: cust, items: wiring }),
      /Tax treatment required/,
    );
  });
  await t(
    "partial payments keep history; paid only at zero balance",
    async () => {
      const { repo, cust } = await fresh();
      const id = await repo.createBill({
        customerId: cust,
        items: wiring,
        taxMode: "none",
      });
      await repo.recordPayment({ billId: id, amount: R(2000), method: "cash" });
      let b = await repo.getBill(id);
      assert.equal(b.status, "partially_paid");
      assert.equal(b.outstanding, R(2700));
      await repo.recordPayment({ billId: id, amount: R(2700), method: "upi" });
      b = await repo.getBill(id);
      assert.equal(b.status, "paid");
      assert.equal(b.outstanding, 0);
      assert.equal(b.payments.length, 2);
      assert.equal(b.payments[0].amount, R(2000));
    },
  );
  await t("overpayment and non-positive payments are rejected", async () => {
    const { repo, cust } = await fresh();
    const id = await repo.createBill({
      customerId: cust,
      items: wiring,
      taxMode: "none",
    });
    await rejects(
      repo.recordPayment({ billId: id, amount: R(5000) }),
      /more than the amount due/,
    );
    await rejects(
      repo.recordPayment({ billId: id, amount: 0 }),
      /more than zero/,
    );
    await rejects(
      repo.recordPayment({ billId: id, amount: -5 }),
      /more than zero/,
    );
    assert.equal((await repo.getBill(id)).payments.length, 0);
  });
  await t("amounts must be whole paise (no floating point)", async () => {
    const { repo, cust } = await fresh();
    await rejects(
      repo.createBill({
        customerId: cust,
        items: [{ description: "x", type: "labour", unitPrice: 10.5 }],
        taxMode: "none",
      }),
      /Invalid amount/,
    );
  });
  await t(
    "cancelled bill is excluded from balances and takes no payment",
    async () => {
      const { repo, cust } = await fresh();
      const id = await repo.createBill({
        customerId: cust,
        items: wiring,
        taxMode: "none",
      });
      assert.equal(await repo.customerBalance(cust), R(4700));
      await repo.cancelBill(id);
      assert.equal(await repo.customerBalance(cust), 0);
      await rejects(
        repo.recordPayment({ billId: id, amount: R(100) }),
        /cancelled/,
      );
    },
  );
  await t("customer balance and totals across several bills", async () => {
    const { repo, cust } = await fresh();
    const a = await repo.createBill({
      customerId: cust,
      items: wiring,
      taxMode: "none",
    });
    await repo.createBill({
      customerId: cust,
      items: [{ description: "Fan", type: "labour", unitPrice: R(1500) }],
      taxMode: "none",
    });
    await repo.recordPayment({ billId: a, amount: R(1000) });
    assert.equal(await repo.customerBalance(cust), R(5200));
    assert.equal(await repo.totalOutstanding(), R(5200));
  });
  await t(
    "editing items recalculates and cannot go below amount already received",
    async () => {
      const { repo, cust } = await fresh();
      const id = await repo.createBill({
        customerId: cust,
        items: wiring,
        taxMode: "none",
      });
      await repo.recordPayment({ billId: id, amount: R(3000) });
      await rejects(
        repo.editBill(id, {
          items: [
            { description: "Wiring", type: "labour", unitPrice: R(2000) },
          ],
          taxMode: "none",
        }),
        /less than the amount already received/,
      );
      await repo.editBill(id, {
        items: [
          ...wiring,
          { description: "Pipe", type: "material", unitPrice: R(500) },
        ],
        taxMode: "none",
      });
      const b = await repo.getBill(id);
      assert.equal(b.total_amount, R(5200));
      assert.equal(b.status, "partially_paid");
      assert.equal(b.outstanding, R(2200));
    },
  );
  await t("similar customer names are offered, never guessed", async () => {
    const { repo } = await fresh();
    await repo.createCustomer({ name: "Rakesh" });
    await repo.createCustomer({ name: "Sunita ji" });
    const names = (await repo.similarCustomers("Ramesh"))
      .map((c) => c.name)
      .sort();
    assert.deepEqual(names, ["Rakesh", "Ramesh ji"]);
  });
  await t(
    "a bill for an unknown customer is rejected (foreign key / ownership)",
    async () => {
      const { repo } = await fresh();
      await rejects(
        repo.createBill({ customerId: "nope", items: wiring, taxMode: "none" }),
        /Customer not found/,
      );
    },
  );
  await t(
    "failed write rolls back completely (no half-saved bill)",
    async () => {
      const { repo, cust, db } = await fresh();
      await rejects(
        repo.createBill({
          customerId: cust,
          items: [
            { description: "ok", type: "labour", unitPrice: R(100) },
            { description: "bad", type: "labour", unitPrice: -1 },
          ],
          taxMode: "none",
        }),
        /Invalid amount/,
      );
      assert.equal((await db.all("SELECT COUNT(*) AS n FROM bills"))[0].n, 0);
    },
  );
  await t("close and reopen: data is still there", async () => {
    const { repo, cust, db } = await fresh();
    const id = await repo.createBill({
      customerId: cust,
      items: wiring,
      taxMode: "none",
    });
    await repo.recordPayment({ billId: id, amount: R(2000) });
    const bytes = db.raw.export();
    const db2 = await openDb(bytes);
    await migrate(db2);
    const repo2 = new Repo(db2, repo.biz);
    const b = await repo2.getBill(id);
    assert.equal(b.customer_name, "Ramesh ji");
    assert.equal(b.outstanding, R(2700));
    assert.equal(b.payments.length, 1);
  });
  await t("rows are marked pending-sync after writes", async () => {
    const { repo, cust } = await fresh();
    await repo.createBill({ customerId: cust, items: wiring, taxMode: "none" });
    const p = await repo.pendingSync();
    assert.equal(p.bills, 1);
    assert.equal(p.bill_items, 2);
    assert.equal(p.customers, 1);
  });
  await t("today's bills and collections", async () => {
    const { repo, cust } = await fresh();
    const id = await repo.createBill({
      customerId: cust,
      items: wiring,
      taxMode: "none",
    });
    await repo.recordPayment({ billId: id, amount: R(1000) });
    const s = await repo.todaySummary(new Date().toISOString().slice(0, 10));
    assert.deepEqual(s, { bills: 1, billed: R(4700), collected: R(1000) });
  });
  await t("today's collections exclude payments from cancelled bills", async () => {
    const { repo, cust } = await fresh();
    const id = await repo.createBill({
      customerId: cust,
      items: wiring,
      taxMode: "none",
    });
    await repo.recordPayment({ billId: id, amount: R(1000) });
    await repo.cancelBill(id);
    const s = await repo.todaySummary(new Date().toISOString().slice(0, 10));
    assert.deepEqual(s, { bills: 0, billed: 0, collected: 0 });
  });
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();
