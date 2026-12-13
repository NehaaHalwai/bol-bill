# STT failover TDD evidence

## Journeys

- A worker gets a code-mixed transcript from Sarvam and a Groq fallback when Sarvam times out, errors, or returns no text.
- If both cloud providers fail, the client gets a generic `STT_UNAVAILABLE` response without provider details or credentials.
- An Android worker can retry with device speech recognition or type the phrase without losing a captured recording.
- One incoming request consumes one daily quota unit regardless of provider attempts.

## RED and GREEN checkpoints

| Stage | Commit | Evidence |
|---|---|---|
| RED | `9cd8b86` | `node tests/stt.test.mjs` failed because `server/stt-route.js` did not exist yet. The test exercised the new endpoint contract and failover chain. |
| GREEN | `c4b2fac` | `npm test` passed, including mocked Sarvam success/timeout/429/empty responses, Groq recovery, safe 503, daily limit, native permission/fallback, and audio retention. `node tests/eval.js` reported 24/24. |

## Test guarantees

| Guarantee | Test | Result |
|---|---|---|
| Sarvam uses multipart `file`, `model=saaras:v4`, `mode=codemix`, keyterms, and leaves `language_code` out for automatic detection; timeout is 8 seconds. | `tests/stt.test.mjs` | PASS |
| Sarvam timeout, 429, and empty text fall through to Groq `whisper-large-v3` with language and vocabulary hint. | `tests/stt.test.mjs` | PASS |
| Neither provider returning text produces only `{ ok:false, code:"STT_UNAVAILABLE" }` at HTTP 503. | `tests/stt.test.mjs` | PASS |
| Daily quota counts once even when the one request calls both providers. | `tests/stt.test.mjs` | PASS |
| Provider keys and full transcripts do not reach logs or error responses. | `tests/stt.test.mjs` | PASS |
| Android plugin asks permission, accepts a transcript, and leaves recovery available for empty or failed recognition. | `tests/native-voice.test.js`, `tests/app-voice-fallback.test.js` | PASS |
| www build copies the native plugin proxy; Android manifest declares recognition-service visibility and microphone permission. | `tests/build-config.test.js`, `tests/native-voice.test.js` | PASS |
| Existing app, DB, cloud, parser, and evaluation behavior remains green. | `npm test`, `node tests/eval.js` | PASS |

## Verification and limits

- `npm test`: PASS (includes all test files; parser 22/22, DB 17/17, cloud 17/17, eval 24/24).
- `node tests/eval.js`: PASS, 24/24.
- `npm run build:www`: PASS; expected Supabase warning because build-time keys were absent.
- `npx cap sync android`: PASS; Capacitor found `@capacitor-community/speech-recognition@8.0.0`.
- `git diff --check` and secret/log grep: PASS; only server log is its listening port.
- Android `assembleDebug`: NOT VERIFIED; Gradle could not find an Android SDK (`ANDROID_HOME` or `sdk.dir` is not configured).
- Type check, lint, and coverage: no matching scripts or coverage instrumentation exist in this plain JavaScript project, so no coverage percentage is claimed.
- Dependency audit: `npm install` reported one high severity advisory, but `npm audit` could not reach `registry.npmjs.org` (DNS `ENOTFOUND`), so the advisory details could not be identified or verified.
- Sarvam API contract checked against the [official REST reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) and [keyterm prompting documentation](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/keyterms). Automatic detection is documented by omitting `language_code`.
