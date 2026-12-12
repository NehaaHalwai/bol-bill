// Versioned SQLite schema (same SQL runs in the Android app and in Node tests). Money = integer paise.
(function (root) {
  const MIGRATIONS = [
    {
      version: 1,
      statements: [
        `CREATE TABLE business (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, language TEXT NOT NULL DEFAULT 'hg', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, dirty INTEGER NOT NULL DEFAULT 1)`,
        `CREATE TABLE customers (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id), name TEXT NOT NULL, phone TEXT, notes TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, dirty INTEGER NOT NULL DEFAULT 1)`,
        `CREATE INDEX idx_customers_name ON customers(business_id, name)`,
        `CREATE TABLE bills (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id), customer_id TEXT NOT NULL REFERENCES customers(id), bill_number TEXT NOT NULL, bill_date TEXT NOT NULL, job_description TEXT, subtotal INTEGER NOT NULL, tax_mode TEXT NOT NULL CHECK (tax_mode IN ('none','gst')), tax_rate INTEGER NOT NULL DEFAULT 0, tax_amount INTEGER NOT NULL, total_amount INTEGER NOT NULL CHECK (total_amount > 0), status TEXT NOT NULL CHECK (status IN ('unpaid','partially_paid','paid','cancelled')), version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, dirty INTEGER NOT NULL DEFAULT 1)`,
        `CREATE INDEX idx_bills_customer ON bills(customer_id)`,
        `CREATE INDEX idx_bills_date ON bills(business_id, bill_date)`,
        `CREATE TABLE bill_items (id TEXT PRIMARY KEY, bill_id TEXT NOT NULL REFERENCES bills(id), description TEXT NOT NULL, item_type TEXT NOT NULL CHECK (item_type IN ('labour','material','other')), quantity INTEGER NOT NULL DEFAULT 1, unit_price INTEGER NOT NULL CHECK (unit_price > 0), line_total INTEGER NOT NULL, position INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, dirty INTEGER NOT NULL DEFAULT 1)`,
        `CREATE TABLE payments (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id), bill_id TEXT NOT NULL REFERENCES bills(id), amount INTEGER NOT NULL CHECK (amount > 0), method TEXT NOT NULL DEFAULT 'unknown' CHECK (method IN ('cash','upi','bank_transfer','other','unknown')), paid_at TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, dirty INTEGER NOT NULL DEFAULT 1)`,
        `CREATE INDEX idx_payments_bill ON payments(bill_id)`,
      ],
    },
  ];
  async function migrate(db) {
    await db.run(
      "CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)",
    );
    const r = await db.all("SELECT value FROM meta WHERE key='schema_version'");
    let v = r.length ? +r[0].value : 0;
    for (const m of MIGRATIONS.filter((x) => x.version > v)) {
      await db.run("BEGIN");
      try {
        for (const s of m.statements) await db.run(s);
        await db.run(
          "INSERT OR REPLACE INTO meta(key,value) VALUES('schema_version',?)",
          [String(m.version)],
        );
        await db.run("COMMIT");
        v = m.version;
      } catch (e) {
        await db.run("ROLLBACK");
        throw e;
      }
    }
    return v;
  }
  const api = { MIGRATIONS, migrate };
  if (typeof module !== "undefined") module.exports = api;
  else root.BBSchema = api;
})(typeof window !== "undefined" ? window : globalThis);
