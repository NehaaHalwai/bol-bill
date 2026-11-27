# Bol-Bill
Voice-first billing + khata for Indian tradespeople. No API keys, no backend.
Run: `docker-compose up --build` then open http://localhost:3000 in **Chrome** (voice needs Chrome; mic works on localhost/HTTPS).
No mic? Tap the demo-phrase chips. Try: "Ramesh ji ke ghar wiring labour 3500 material 1200 GST nahi", "Sharma ji ka kitna baaki hai", "Is hafte kitna kamaya".
Logic: src/numbers.js (number words), src/parser.js (bill fields), src/khata.js (data + fuzzy match), src/deva.js (Devanagari to Roman), src/voice.js (speech), src/app.js (UI).
