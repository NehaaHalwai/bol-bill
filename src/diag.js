// "Device check": proves SQLite, microphone and server all work INSIDE the Android app.
function vDiag() {
  return (
    head("Device check", "Android only") +
    `<div class=narrow><button class="btn" onclick="runDiag()">Run checks</button><pre id=diag class=card style="white-space:pre-wrap;font:13px/1.5 var(--mono)">Press Run checks</pre><button class="btn ghost" onclick="go('home')">Back</button></div>`
  );
}
async function runDiag() {
  const out = [],
    show = () => {
      const e = document.getElementById("diag");
      if (e) e.textContent = out.join("\n");
    };
  const ok = (c, m) => {
    out.push((c ? "PASS  " : "FAIL  ") + m);
    show();
    return c;
  };
  try {
    ok(true, "app version " + (window.BB_VERSION || "dev"));
    try {
      const r = await fetch((window.BB_API || "") + "/api/health"),
        j = await r.json();
      ok(r.ok, "server reachable, speech provider: " + j.provider);
    } catch (e) {
      ok(false, "server not reachable (" + e.message + ")");
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      ok(true, "microphone permission granted");
    } catch (e) {
      ok(false, "microphone: " + e.name);
    }
    if (!(
      window.Capacitor &&
      Capacitor.isNativePlatform &&
      Capacitor.isNativePlatform()
    )) {
      out.push("SKIP  SQLite check: open this inside the Android app");
      return show();
    }
    const db = await BBCapacitorDb.open("diag_" + Date.now());
    ok(true, "database opened");
    ok((await BBSchema.migrate(db)) == 1, "schema created (version 1)");
    const biz = await BBRepo.Repo.createBusiness(db, { name: "Check" }),
      repo = new BBRepo.Repo(db, biz),
      cust = await repo.createCustomer({ name: "Ramesh ji" });
    const bill = await repo.createBill({
      customerId: cust,
      items: [
        { description: "Wiring", type: "labour", unitPrice: 350000 },
        { description: "Material", type: "material", unitPrice: 120000 },
      ],
      taxMode: "none",
    });
    ok(
      (await repo.getBill(bill)).total_amount == 470000,
      "bill total 4700 rupees saved",
    );
    await repo.recordPayment({ billId: bill, amount: 200000, method: "cash" });
    const b = await repo.getBill(bill);
    ok(
      b.status == "partially_paid" && b.outstanding == 270000,
      "partial payment: 2700 rupees still due",
    );
    let blocked = false;
    try {
      await repo.recordPayment({ billId: bill, amount: 999999 });
    } catch (e) {
      blocked = true;
    }
    ok(blocked, "overpayment is rejected");
    ok((await repo.khata())[0].outstanding == 270000, "khata balance correct");
    out.push(
      "",
      "All checks done. If everything says PASS the phone is ready.",
    );
    show();
  } catch (e) {
    ok(false, "unexpected error: " + e.message);
  }
}
