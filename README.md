# Bol-Bill — बोलो, बिल बन गया

**A voice-first bill and khata (credit ledger) app for India's independent tradespeople**: electricians, plumbers, tailors, carpenters and mechanics.

Built solo for the **Scaler × Wispr Flow "India Runs on Voice"** hackathon · Track: Livelihoods and small business.

**Live server:** https://bol-bill.onrender.com · **Android app:** build it from this repo (see below)

---

## The problem

When a job ends, the customer says *"Bill dena"*, and there is no bill. Tradespeople don't carry bill books or use billing software. They lose track of who has paid and who still owes them, and with no record of income, small loans are hard to get. Most apps are built for typing: forms, item lists and English menus. That fails for someone with busy hands, a basic phone and Hindi or Marathi as a first language.

## The solution

Say the job out loud. Bol-Bill builds the bill, lets you correct it, saves it to your khata and sends it on WhatsApp.

> "Ramesh ke ghar fan repair kiya. Labour do hazaar, material pandrah sau. Abhi ek hazaar diye."

| Field | Result |
|---|---|
| Customer | Ramesh |
| Work | Fan repair |
| Labour | ₹2,000 |
| Material | ₹1,500 |
| Total | ₹3,500 |
| Received | ₹1,000 |
| Pending | ₹2,500 |

Nothing is saved until the worker confirms, so a misheard word never becomes a wrong record.

## Features

**Built**
- Voice bills in Hindi, Marathi and Hinglish, with a no-voice keypad and typing fallback.
- Understands Indian number words (dedh, dhai, saade teen hazaar, pachaas, …), GST, advances ("abhi 1000 diye"), half payments ("aadha diya") and quantity × rate ("2 fan, 1200 each").
- Confirm screen: correct or add items before saving.
- Khata ledger per customer with part payments. Each payment keeps its own date and is never overwritten.
- Voice questions and commands, answered aloud: *"Is hafte kitna kamaya?"*, *"Is mahine kitna kamaya?"*, *"Kiske baaki hai?"*, *"Ramesh ka kitna baaki hai?"*, *"Ramesh ne 500 diye"* (records a payment), *"Ramesh ka bill bhejo"* (opens WhatsApp).
- WhatsApp bill, payment reminder and customer statement.
- **Kamai passbook:** received this week and this month, pending amount, who owes what, and a printable income statement.
- Noise meter with a warning in loud shops.
- **Accounts:** sign up and log in with email and password, with shop details (name, trade, phone, UPI ID, language).
- **Cloud backup and restore:** the khata is saved to Supabase after every change and restored when you log in on another phone. Each account's data is separate, and logging out keeps data on the phone.
- Backup and restore to a file.
- Native Android app (Capacitor).

**Planned**
- Customer profile screen, cancel bill, editing every field on the confirm screen.
- UPI QR code and shop details on shared bills.
- AI-assisted extraction with the rule parser as fallback.
- Offline conflict handling, GST invoices, PDF bills, more languages.

## How it works

```
Phone mic → audio → Speech server (Sarvam Saaras v4 → Whisper large-v3 on Groq)
          ↘ Capacitor phone speech recognition (Android fallback)
          ↘ browser speech recognition / typed phrase / keypad (last resort)
text → language normalisation → rule-based parser → editable draft
     → read-back → confirm → local khata (on-device)
                           → Supabase (accounts, row-level security, backup)
```

Speech recognition runs through the server so provider keys never ship inside the app. Each cloud request tries Sarvam Saaras v4 first (`codemix`, automatic language detection, 8-second timeout), then Groq Whisper large-v3 with the selected Hindi, Marathi or English hint and the shop vocabulary prompt. If both providers fail, the server returns `503 STT_UNAVAILABLE`. On Android, a network or server failure then switches to the phone's speech recognizer; if that cannot return a transcript, the recorded audio stays available while the user types the phrase or uses the keypad. The diagnostics screen reports the configured server provider chain.

## Tech stack

| Layer | Technology |
|---|---|
| App | Vanilla JavaScript, HTML, CSS (no framework) |
| Android | Capacitor 8 (Gradle 9.5.0, JDK 21) |
| Speech to text | Sarvam Saaras v4 then Groq Whisper large-v3 (server); Capacitor native speech and browser fallback |
| Understanding | Custom rule-based parser for Hindi, Marathi, Hinglish and Indian number words |
| Server | Node.js, Express, Multer; Docker; hosted on Render |
| Accounts and cloud | Supabase Auth and PostgreSQL with Row Level Security |
| On-device data | Local storage with file backup; tested SQLite data layer |
| Tests | Plain Node scripts: parser, accuracy set, data layer, cloud, build config |

## Run the tests

```bash
npm install
npm test
node tests/eval.js      # accuracy on the 24-sentence off-script set
```

## Run the speech server

```bash
cd server
npm install
GROQ_API_KEY=your_key npm start     # Windows: set GROQ_API_KEY=your_key && npm start
```

Server environment variables:

- `SARVAM_API_KEY` — Sarvam subscription key; kept on the server only.
- `GROQ_API_KEY` — Groq key for the fallback provider; kept on the server only.
- `STT_DAILY_LIMIT` — maximum accepted STT requests per server-local day (default `400`). A request is counted once before provider failover.
- `PORT` — HTTP listener port.
- Optional endpoint overrides for tests or private gateways: `SARVAM_URL` and `GROQ_URL`.

`POST /api/stt` accepts multipart audio up to 2 MB. Success is `{ ok, text, provider, ms }`; when neither provider returns usable text, it responds with `503 { ok:false, code:"STT_UNAVAILABLE" }`. `GET /api/health` reports which providers are configured. No API keys or transcripts are logged. The Render health check is `GET /api/health`.

The Android client uses `@capacitor-community/speech-recognition` 8.0.0, which targets Capacitor 8. It asks for speech-recognition/microphone permission when the native engine is first needed. The generated `www/` build includes the plugin's browser proxy from the installed package before Capacitor sync.

## Supabase setup

1. Create a free Supabase project.
2. Authentication → Providers → Email: turn **off** "Confirm email" for the demo.
3. Run `supabase-accounts.sql` (tables `profiles` and `khata_backup`, with Row Level Security policies) in the SQL Editor.
4. Use only the **Project URL** and the **publishable (anon) key** in the app. Never use or commit the `service_role` key.

## Build the Android app (Windows Command Prompt)

Requirements: Node.js, Android Studio, **JDK 21**, USB debugging on the phone.

```bat
set "API_URL=https://bol-bill.onrender.com"
set "SUPABASE_URL=https://YOUR-PROJECT.supabase.co"
set "SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY"
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.x.x-hotspot"
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"

npm install
npm run sync
cd android
gradlew.bat assembleDebug
"%ANDROID_HOME%\platform-tools\adb.exe" install -r app\build\outputs\apk\debug\app-debug.apk
```

The APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`. `API_URL` must point to the deployed server over HTTPS. Without the Supabase variables the app opens in guest mode.

## Deploy the server on Render

Create a Docker web service, set `SARVAM_API_KEY`, `GROQ_API_KEY`, and `STT_DAILY_LIMIT`, and use `/api/health` as the health check. The free plan sleeps when idle, so open the health URL before a demo or use an uptime monitor.

## Project structure

```
src/        app screens, parser, number words, recorder, voice, cloud, khata
server/     speech-to-text server (Express)
android/    Capacitor Android project
tests/      parser, accuracy set, data layer, cloud, build config
scripts/    build script (injects API and Supabase values)
docs/       design decisions
```

## Limits

- Speech accuracy depends on the engine and drops in very loud places. The confirm screen, keypad and typing are the safety net.
- Marathi grammar is only partly parsed. Hindi and Hinglish are strongest.
- Cloud backup is whole-khata backup, not per-record sync.
- A simple bill, not a GST-compliant tax invoice.

## Author

Neha Halwai · Maharashtra, India
