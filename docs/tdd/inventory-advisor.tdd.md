# Inventory charts and Salah advisor TDD evidence

## Source plan and user journeys

Journeys were derived from the request during this TDD run:

- A shop owner can compare best sellers, remaining stock, seven-day sales, and profit using inline charts.
- A shop owner sees immediate deterministic tips from local inventory and account data, and can hear those tips in the selected language.
- A shop owner can optionally receive a Sarvam rewrite based only on numeric summaries; failures or unprovided numbers keep the deterministic tips.

## Sarvam documentation check

The official [Chat Completion V2 reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2) documents `POST /v2/chat/completions`, an OpenAI-compatible `messages` payload, `api-subscription-key` authentication, and `sarvam-105b` as the flagship chat model. The implementation uses that endpoint and model. The request body to Sarvam contains only the allowlisted numeric summaries; customer and item names remain local. `SARVAM_API_KEY` is read from the server environment and used only in the authentication header.

## RED/GREEN checkpoints

- RED checkpoint: `e7df188` on branch `inventory`. New tests failed because `profitByDay` and the advice modules were not implemented. The focused UI checks also lacked chart and Salah screen output.
- GREEN: `npm test` passed, including mocked Sarvam success, invented-number rejection, timeout/error fallback, privacy and rate-limit checks. `npm run build:www`, `node --check server/index.js`, and `git diff --check` passed.

## Test guarantees

| Guarantee | Test | Type | Result |
|---|---|---|---|
| Stock chart series expose daily sales, profit, quantity sold, and weekday totals | `tests/stock.test.js` | Unit | PASS |
| Deterministic insights include fast sales, stock days remaining, slow stock, large dues, and best weekday; rewritten requests contain only numeric summaries and language | `tests/advice.test.js` | Unit | PASS |
| Client keeps local advice after network failure or AI output that adds a digit or number word | `tests/advice.test.js` | Unit | PASS |
| Server uses Sarvam 105B V2, filters personal input fields, rejects unsupported numbers, enforces six-second timeout, and rate limits requests | `tests/advice-server.test.mjs` | Integration | PASS |
| Inventory screen renders all three inline SVG charts; Salah screen has a Pucho button that reads local tips | `tests/ui-polish.test.js` | UI harness | PASS |
| Existing project regressions stay green | `npm test` | Regression | PASS |

## Coverage and known gaps

The repository has no coverage command or browser E2E harness, so percentage coverage and real-browser rendering were not measured. API behavior is tested through its route handler with mocked `fetch`, rather than a live Sarvam request. No third-party dependency was added.
