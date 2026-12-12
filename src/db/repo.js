// Data layer: every business rule about bills, payments and balances lives here (UI-independent, tested).
(function (root) {
  const now = () => new Date().toISOString();
  const uuid = () =>
    root.crypto && root.crypto.randomUUID
      ? root.crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          return (c == "x" ? r : (r & 3) | 8).toString(16);
        });
  const lev = (a, b) => {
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
  };
  const OUT = `b.total_amount - COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.bill_id = b.id), 0)`;

  class Repo {
    constructor(db, businessId) {
      this.db = db;
      this.biz = businessId;
    }
    static async createBusiness(db, { name, phone = null, language = "hg" }) {
      const id = uuid(),
        t = now();
      await db.run(
        "INSERT INTO business(id,name,phone,language,created_at,updated_at) VALUES(?,?,?,?,?,?)",
        [id, name, phone, language, t, t],
      );
      return id;
    }
    async _tx(fn) {
      await this.db.run("BEGIN");
      try {
        const r = await fn();
        await this.db.run("COMMIT");
        return r;
      } catch (e) {
        await this.db.run("ROLLBACK");
        throw e;
      }
    }
    async createCustomer({ name, phone = null }) {
      name = String(name || "").trim();
      if (!name) throw new Error("Customer name required");
      const id = uuid(),
        t = now();
      await this.db.run(
        "INSERT INTO customers(id,business_id,name,phone,created_at,updated_at) VALUES(?,?,?,?,?,?)",
        [id, this.biz, name, phone, t, t],
      );
      return id;
    }
    async similarCustomers(name) {
      // never guess: caller shows these and asks the worker to choose
      const q = String(name || "")
        .trim()
        .toLowerCase();
      if (!q) return [];
      const all = await this.db.all(
        "SELECT id,name,phone FROM customers WHERE business_id=? AND deleted_at IS NULL",
        [this.biz],
      );
      return all.filter((c) => {
        const n = c.name.toLowerCase();
        return n == q || n.startsWith(q) || q.startsWith(n) || lev(n, q) <= 2;
      });
    }
    _price(items, taxMode, taxRate) {
      if (!["none", "gst"].includes(taxMode))
        throw new Error("Tax treatment required: choose No GST or a GST rate");
      if (taxMode == "gst" && ![5, 12, 18, 28].includes(taxRate))
        throw new Error("Invalid GST rate");
      if (!Array.isArray(items) || !items.length)
        throw new Error("Add at least one item");
      const rows = items.map((it, i) => {
        const q = it.quantity == null ? 1 : it.quantity;
        if (
          !Number.isInteger(q) ||
          q < 1 ||
          !Number.isInteger(it.unitPrice) ||
          it.unitPrice <= 0
        )
          throw new Error("Invalid amount in item " + (i + 1));
        return {
          description: String(it.description || "Kaam").trim() || "Kaam",
          type: ["labour", "material", "other"].includes(it.type)
            ? it.type
            : "other",
          q,
          up: it.unitPrice,
          lt: q * it.unitPrice,
        };
      });
      const subtotal = rows.reduce((s, r) => s + r.lt, 0),
        tax = taxMode == "gst" ? Math.round((subtotal * taxRate) / 100) : 0;
      return {
        rows,
        subtotal,
        tax,
        total: subtotal + tax,
        rate: taxMode == "gst" ? taxRate : 0,
      };
    }
    async _insertItems(billId, rows, t) {
      for (let i = 0; i < rows.length; i++)
        await this.db.run(
          "INSERT INTO bill_items(id,bill_id,description,item_type,quantity,unit_price,line_total,position,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
          [
            uuid(),
            billId,
            rows[i].description,
            rows[i].type,
            rows[i].q,
            rows[i].up,
            rows[i].lt,
            i,
            t,
            t,
          ],
        );
    }
    async createBill({
      customerId,
      jobDescription = "",
      items,
      taxMode,
      taxRate = 0,
      billDate,
    }) {
      const p = this._price(items, taxMode, taxRate);
      return this._tx(async () => {
        if (
          !(
            await this.db.all(
              "SELECT id FROM customers WHERE id=? AND business_id=? AND deleted_at IS NULL",
              [customerId, this.biz],
            )
          ).length
        )
          throw new Error("Customer not found");
        const n =
          (
            await this.db.all(
              "SELECT COUNT(*) AS n FROM bills WHERE business_id=?",
              [this.biz],
            )
          )[0].n + 1;
        const id = uuid(),
          t = now();
        await this.db.run(
          "INSERT INTO bills(id,business_id,customer_id,bill_number,bill_date,job_description,subtotal,tax_mode,tax_rate,tax_amount,total_amount,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'unpaid',?,?)",
          [
            id,
            this.biz,
            customerId,
            "B-" + String(n).padStart(4, "0"),
            billDate || t,
            jobDescription,
            p.subtotal,
            taxMode,
            p.rate,
            p.tax,
            p.total,
            t,
            t,
          ],
        );
        await this._insertItems(id, p.rows, t);
        return id;
      });
    }
    async _paid(billId) {
      return (
        await this.db.all(
          "SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE bill_id=?",
          [billId],
        )
      )[0].s;
    }
    async _refresh(billId) {
      const b = (
        await this.db.all(
          "SELECT total_amount AS t, status AS s FROM bills WHERE id=?",
          [billId],
        )
      )[0];
      if (b.s == "cancelled") return;
      const paid = await this._paid(billId),
        st = paid == 0 ? "unpaid" : paid >= b.t ? "paid" : "partially_paid";
      await this.db.run(
        "UPDATE bills SET status=?, version=version+1, updated_at=?, dirty=1 WHERE id=?",
        [st, now(), billId],
      );
    }
    async recordPayment({ billId, amount, method = "unknown", paidAt }) {
      if (!Number.isInteger(amount) || amount <= 0)
        throw new Error("Payment must be more than zero");
      return this._tx(async () => {
        const b = (
          await this.db.all(
            "SELECT total_amount AS t, status AS s FROM bills WHERE id=? AND business_id=?",
            [billId, this.biz],
          )
        )[0];
        if (!b) throw new Error("Bill not found");
        if (b.s == "cancelled") throw new Error("Bill is cancelled");
        if (amount > b.t - (await this._paid(billId)))
          throw new Error("Payment is more than the amount due");
        const id = uuid(),
          t = now();
        await this.db.run(
          "INSERT INTO payments(id,business_id,bill_id,amount,method,paid_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",
          [id, this.biz, billId, amount, method, paidAt || t, t, t],
        );
        await this._refresh(billId);
        return id;
      });
    }
    async editBill(billId, { items, taxMode, taxRate = 0, jobDescription }) {
      const p = this._price(items, taxMode, taxRate);
      return this._tx(async () => {
        const b = (
          await this.db.all(
            "SELECT status AS s FROM bills WHERE id=? AND business_id=?",
            [billId, this.biz],
          )
        )[0];
        if (!b) throw new Error("Bill not found");
        if (b.s == "cancelled") throw new Error("Bill is cancelled");
        if (p.total < (await this._paid(billId)))
          throw new Error("New total is less than the amount already received");
        const t = now();
        await this.db.run("DELETE FROM bill_items WHERE bill_id=?", [billId]);
        await this._insertItems(billId, p.rows, t);
        await this.db.run(
          "UPDATE bills SET subtotal=?, tax_mode=?, tax_rate=?, tax_amount=?, total_amount=?, job_description=COALESCE(?,job_description), version=version+1, updated_at=?, dirty=1 WHERE id=?",
          [
            p.subtotal,
            taxMode,
            p.rate,
            p.tax,
            p.total,
            jobDescription == null ? null : jobDescription,
            t,
            billId,
          ],
        );
        await this._refresh(billId);
      });
    }
    async cancelBill(billId) {
      await this.db.run(
        "UPDATE bills SET status='cancelled', version=version+1, updated_at=?, dirty=1 WHERE id=? AND business_id=?",
        [now(), billId, this.biz],
      );
    }
    async getBill(billId) {
      const b = (
        await this.db.all(
          "SELECT b.*, c.name AS customer_name, c.phone AS customer_phone FROM bills b JOIN customers c ON c.id=b.customer_id WHERE b.id=? AND b.business_id=?",
          [billId, this.biz],
        )
      )[0];
      if (!b) return null;
      b.items = await this.db.all(
        "SELECT * FROM bill_items WHERE bill_id=? ORDER BY position",
        [billId],
      );
      b.payments = await this.db.all(
        "SELECT * FROM payments WHERE bill_id=? ORDER BY paid_at, created_at",
        [billId],
      );
      b.paid = b.payments.reduce((s, p) => s + p.amount, 0);
      b.outstanding = b.status == "cancelled" ? 0 : b.total_amount - b.paid;
      return b;
    }
    listBills({ customerId, status, limit = 50 } = {}) {
      const w = ["b.business_id=?"],
        a = [this.biz];
      if (customerId) {
        w.push("b.customer_id=?");
        a.push(customerId);
      }
      if (status) {
        w.push("b.status=?");
        a.push(status);
      }
      return this.db.all(
        `SELECT b.id,b.bill_number,b.bill_date,b.job_description,b.total_amount,b.status,c.name AS customer_name, CASE WHEN b.status='cancelled' THEN 0 ELSE ${OUT} END AS outstanding FROM bills b JOIN customers c ON c.id=b.customer_id WHERE ${w.join(" AND ")} ORDER BY b.bill_date DESC, b.created_at DESC LIMIT ?`,
        [...a, limit],
      );
    }
    async khata() {
      // customers with what they owe, biggest first
      return this.db.all(
        `SELECT c.id, c.name, c.phone, COALESCE(SUM(CASE WHEN b.status='cancelled' THEN 0 ELSE ${OUT} END),0) AS outstanding, COUNT(b.id) AS bills FROM customers c LEFT JOIN bills b ON b.customer_id=c.id WHERE c.business_id=? AND c.deleted_at IS NULL GROUP BY c.id ORDER BY outstanding DESC, c.name`,
        [this.biz],
      );
    }
    async totalOutstanding() {
      return (await this.khata()).reduce((s, c) => s + c.outstanding, 0);
    }
    async customerBalance(id) {
      return (await this.khata()).find((c) => c.id == id)?.outstanding ?? 0;
    }
    async todaySummary(day) {
      // day = "YYYY-MM-DD"
      const bills = (
        await this.db.all(
          "SELECT COUNT(*) AS n, COALESCE(SUM(total_amount),0) AS s FROM bills WHERE business_id=? AND status<>'cancelled' AND substr(bill_date,1,10)=?",
          [this.biz, day],
        )
      )[0];
      const paid = (
        await this.db.all(
            "SELECT COALESCE(SUM(p.amount),0) AS s FROM payments p JOIN bills b ON b.id=p.bill_id WHERE p.business_id=? AND b.status<>'cancelled' AND substr(p.paid_at,1,10)=?",
          [this.biz, day],
        )
      )[0];
      return { bills: bills.n, billed: bills.s, collected: paid.s };
    }
    async pendingSync() {
      const o = {};
      for (const t of ["customers", "bills", "bill_items", "payments"])
        o[t] = (
          await this.db.all(`SELECT COUNT(*) AS n FROM ${t} WHERE dirty=1`)
        )[0].n;
      return o;
    }
  }
  const api = { Repo, uuid };
  if (typeof module !== "undefined") module.exports = api;
  else root.BBRepo = api;
})(typeof window !== "undefined" ? window : globalThis);
