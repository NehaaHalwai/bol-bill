// Android adapter: talks to @capacitor-community/sqlite. TO BE VALIDATED ON A PHYSICAL PHONE (Phase 2).
(function () {
  async function open(name = "bolbill") {
    const p = window.Capacitor.Plugins.CapacitorSQLite;
    await p.createConnection({
      database: name,
      version: 1,
      encrypted: false,
      mode: "no-encryption",
      readonly: false,
    });
    await p.open({ database: name });
    await p.execute({
      database: name,
      statements: "PRAGMA foreign_keys=ON;",
      transaction: false,
    });
    return {
      run: async (statement, values = []) => {
        if (
          /^\s*(BEGIN|COMMIT|ROLLBACK|CREATE|DROP|ALTER|PRAGMA)/i.test(
            statement,
          )
        ) {
          await p.execute({
            database: name,
            statements: statement + ";",
            transaction: false,
          });
          return { changes: 0 };
        }
        const r = await p.run({
          database: name,
          statement,
          values,
          transaction: false,
        });
        return { changes: (r.changes && r.changes.changes) || 0 };
      },
      all: async (statement, values = []) =>
        (await p.query({ database: name, statement, values })).values || [],
    };
  }
  window.BBCapacitorDb = { open };
})();
