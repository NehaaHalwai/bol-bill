# Inventory TDD evidence

## Source plan and journeys

Journeys were derived from the inventory request during this TDD run.

- A shop owner can maintain stock using an append-only movement history that survives local and cloud restore.
- A shop owner can review stock, low-stock items, weighted cost, sales, and profit.
- A shop owner can record purchases and sales only after reviewing a confirmation sheet; a sale exceeding stock requires a second explicit confirmation.
- A shop owner can use Hindi, Marathi, Hinglish, or English voice phrases for stock changes and stock questions without guessed quantities or rates.

## RED/GREEN checkpoints

- RED checkpoint `c0567d6` on branch `inventory`: added storage/cloud regression tests, stock unit tests, and stock command evaluation cases. `node tests/stock.test.js` failed because `src/stock.js` did not exist; `node tests/cloud.test.js` failed because `K.clean` dropped inventory on reload.
- GREEN validation: `npm test` passed, including parser, database, cloud, app, and inventory checks. `node tests/eval.js` reported `ACCURACY 40/40 = 100%`. `npm run build:www` completed and emitted the expected warning that this build had no Supabase environment values.

## Test guarantees

| Guarantee | Test | Type | Result |
|---|---|---|---|
| Weighted purchase cost, stock totals, low stock, best sellers, profit, daily sales, valuation, and oversell detection are derived from moves | `tests/stock.test.js` | Unit | PASS |
| Missing rate or quantity remains missing; Hindi, Marathi, Hinglish, and English inventory phrases classify correctly | `tests/eval-sentences.json` via `node tests/eval.js` | Evaluation | PASS, 40/40 |
| Voice purchase/sale opens confirmation; it records only after confirmation; overselling requires a second confirmation | `tests/app-features.test.js` | Integration | PASS |
| Inventory metadata and movement records survive `K.clean`, local save/load, cloud upload, and cloud pull/restore | `tests/cloud.test.js` | Integration | PASS |
| Existing parser, DB, UI, cloud, and voice behaviors remain passing | `npm test` | Regression | PASS |

## Coverage and known gaps

There is no coverage script or coverage dependency in this project, so a percentage was not available. UI confirmation is covered through the app VM harness rather than a real-device/browser automation run. Inventory movements are local and cloud backed through the existing `D` object; no separate database migration was added.

## Verification

- `npm test` — PASS.
- `node tests/eval.js` — PASS, 40/40.
- `npm run build:www` — PASS; build warning indicates Supabase environment values were not supplied.
- `git diff --check` — PASS.
- Secret-pattern scan over `src`, `tests`, `index.html`, and `scripts` — no matching service-role or key patterns.
