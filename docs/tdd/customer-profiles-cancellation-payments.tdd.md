# TDD evidence: customer profiles, bill cancellation, and voice payments

## Source and journeys

No plan file was provided. Journeys were derived from the requested behavior: inspect a customer's account and update their phone; cancel a bill without erasing it; edit a bill before saving; send complete WhatsApp details; work offline; and review a spoken payment before recording it.

## RED / GREEN evidence

- RED: `node tests/app-features.test.js` failed because the customer ledger lacked an editable phone field. `node tests/db.test.js` reported 16/17 passing; the new case showed that payments for cancelled bills still counted in today's collections.
- GREEN: `npm test` exited 0. The app regression test passed; parser 22/22, database 17/17, cloud 17/17; sentence evaluation 24/24 (100%); both build-config checks passed.
- Checkpoints: `27c2783` records the regression tests; `399112f` records the implementation after the suite passed.

## Guarantees

| What is guaranteed | Test | Type | Result |
|---|---|---|---|
| Customer profile shows phone, totals, bills, and payment history; phone edits update all customer bills | `tests/app-features.test.js` | App integration | PASS |
| Cancellation retains the bill, marks it cancelled, removes it from pending and Kamai, and hides bill actions | `tests/app-features.test.js`; `tests/db.test.js` | App + database integration | PASS |
| Editing a bill reconciles received amount history without duplicating payment records | `tests/app-features.test.js` | App integration | PASS |
| WhatsApp bill and reminder messages include shop, owner, and UPI details | `tests/app-features.test.js` | App integration | PASS |
| Offline state displays a retry notice | `tests/app-features.test.js` | App integration | PASS |
| Voice payment displays customer, amount, and pending before saving | `tests/app-features.test.js` | App integration | PASS |
| Today's collection excludes payments for cancelled bills | `tests/db.test.js` | Database integration | PASS |

## Coverage and gaps

The project has no coverage command or coverage instrumentation configured. `npm test` was run, but a percentage is unavailable. The new app test uses a VM DOM stub; it does not exercise the rendered screens in a real browser.
