# Bol-Bill — बोलो, बिल बन गया

**A voice-first bill + khata (credit ledger) for India's independent tradespeople** — electricians, plumbers, tailors, carpenters and mechanics.
Built for the Scaler × Wispr Flow *India Runs on Voice* hackathon · Theme: **Livelihoods and small business**.

## The problem
When a job ends, the customer says *"Bill dena"* — and there is no bill. Tradespeople don't carry bill books or use billing software, so they promise to send one later and usually don't. They lose track of who has paid and who still owes them, and with no record of income they struggle to get loans. Existing apps are built for typing: forms, item lists, English menus. That fails for someone with dirty hands, a basic phone, and Hindi or Marathi as their first language.

## The solution
Say the job out loud. Bol-Bill builds the bill, lets you correct it, and sends it on WhatsApp.

> "Ramesh ko wiring ke paanch hazaar aur pipe ke do hazaar ka bill bana do"
> → Customer **Ramesh** · Wiring ₹5,000 · Pipe ₹2,000 · **Total ₹7,000** → confirm → WhatsApp.

## Key features
- **Speak or dictate a bill** — multi-item, GST (0/5/12/18/28%), advance/partial payment ("abhi 2000 diye hain").
- **Three voice paths:** Wispr Flow dictation into the text box · browser microphone (Web Speech API) · no-voice keypad for noisy shops.
- **Always confirm before saving** — every line is editable; add, change or delete items by voice or typing.
- **Khata:** customer list (search, Sab/Baaki/Clear), per-customer ledger, edit/delete any bill, partial payments.
- **Voice queries:** "Sharma ji ka kitna baaki hai?", "Is hafte kitna kamaya?"
- **WhatsApp:** share a bill, a payment reminder or a full customer statement.
- **Kamai Passbook:** monthly income statement (billed / received / pending) with PDF export.
- **Noise awareness:** live level meter and a warning when the surroundings are too loud.
- **Backup & restore** of all records as a JSON file.

## Languages
| Mode | Speech engine locale | Notes |
|---|---|---|
| हिंदी | `hi-IN` | Devanagari output is converted to Roman keywords and numbers by `src/deva.js` |
| मराठी | `mr-IN` (falls back to `hi-IN`) | Works for sentences with the same keywords and numbers; Marathi grammar is **not** fully parsed |
| Hinglish | `hi-IN` | Best accuracy for mixed Hindi + English speech |
| English | `en-IN` | |

## How voice works
```mermaid
flowchart LR
  A[Shopkeeper speaks] --> B{Input}
  B -->|Wispr Flow dictation| C[Text box]
  B -->|Browser mic: Web Speech API| C
  B -->|No voice: keypad| F
  C --> D[deva.js + numbers.js\nDevanagari to Roman, spoken numbers to digits]
  D --> E[parser.js\ncustomer, items, GST, payment]
  E --> F[Confirm screen\nedit, add, delete items]
  F --> G[(localStorage khata)]
  G --> H[Ledger, Kamai, Backup]
  F --> I[WhatsApp / PDF]
```
**Wispr Flow:** the app has a dedicated text box built for Wispr Flow dictation (Flow types into any text field). This is *dictation into the app*, not a custom Wispr API integration — the Flow Voice API is access-controlled.
**Parser:** a transparent rule-based parser (no external AI, no API keys). It is fast and works offline, but it only understands the patterns below.

### Example sentences (all covered by tests)
```
Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi
Ramesh ko wiring ke paanch hazaar aur pipe ke do hazaar ka bill bana do
Ramesh ji ke ghar wiring ka 3500 material ka 1200 abhi 2000 diye hain
Sunita ji ka blouse silai 600 aur astar 250, 400 mile
Patil ji ka nal ka kaam teen hazaar paanch sau mil gaya
Patil Electronics ke 8000 baaki hai
रमेश को वायरिंग के पांच हजार और पाइप के दो हजार का बिल बना दो
```

## Run it
```bash
docker-compose up --build      # then open http://localhost:3000 in Chrome
```
No API keys, no backend, no database. Voice needs Chrome/Edge with microphone permission (Chrome's speech service needs internet). Without a mic, tap the demo phrases or use the no-voice keypad.

## Tests
```bash
node tests/parser.test.js      # 14/14 passing
```
Covers Hinglish, Devanagari Hindi, multi-item sentences, advances, GST, Flow-style punctuation, garbage input and injection characters.

## Project structure
```
index.html          UI shell and styles (self-hosted fonts in /fonts)
src/numbers.js      spoken Hindi/Marathi/English numbers → digits
src/deva.js         Devanagari → Roman keywords and numbers
src/parser.js       multi-item bill parser, input sanitising
src/khata.js        localStorage ledger, sanitising of stored/restored data
src/voice.js        Web Speech API, noise meter, voice selection
src/app.js          screens and flows
tests/parser.test.js
Dockerfile, docker-compose.yml   (nginx serves the static app)
```

## Known limitations (honest)
- **Data lives in the browser** (`localStorage`). Clearing site data erases it — use **Backup download** regularly. No accounts or multi-device sync yet.
- **Speech accuracy depends on the browser's engine** and degrades in loud places. Mitigations: Wispr Flow, headset mic, the noise warning, the no-voice keypad and an always-visible correction step.
- **Rule-based parser:** unusual sentence structures can be missed, which is why nothing is saved before the confirm screen.
- Marathi grammar is not fully parsed. Spoken replies use the browser's voice, which can sound robotic.
- This is a simple bill, not a GST-compliant tax invoice (no GSTIN/HSN). PDF export uses the browser's Print to PDF.

## Roadmap
Cloud sync and login · LLM-based extraction with the rule parser as fallback · cloud speech-to-text for noisy environments · GST-compliant invoices · UPI payment links.

## Install as a phone app (PWA)
Open the deployed HTTPS URL on your phone. **Android Chrome:** menu, *Install app*. **iPhone Safari:** Share, *Add to Home Screen*. It opens full-screen with its own icon and works offline (cloud voice needs internet; keypad and typed entry work offline).

## Cloud voice (optional, free)
Set `GROQ_API_KEY` (free at console.groq.com) to use Whisper large-v3 speech-to-text through the built-in server. Sarvam is supported as a paid alternative (`STT_PROVIDER=sarvam`). Without a key the app falls back to the browser microphone. Compare engines on your own recordings with `node eval/run.js`.

## Android app
Push to the `finale` branch (or run the *Build Android APK* workflow). Download the `bol-bill-debug-apk` artifact, install it, open **Home > Backup > Device check** and press *Run checks*.
