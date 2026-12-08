# Scoring proxy (Cloudflare Worker)

The GitHub Pages site is static, so an AI key placed in it would be visible to anyone. This Worker holds the key and forwards the scoring prompt to the AI provider. It runs on Cloudflare's free plan (100,000 requests a day).

- `worker.js`: the whole Worker, one file, no dependencies.
- Providers: OpenAI (`OPENAI_API_KEY`, default model `gpt-4o-mini`), Google Gemini (`GEMINI_API_KEY`, `gemini-2.5-flash`, free tier), Groq (`GROQ_API_KEY`, `llama-3.3-70b-versatile`, free tier). Set `PROVIDER` to choose when more than one key is set, and `MODEL` to override the model.
- Only the sites in `ALLOWED_ORIGINS` (default: the GitHub Pages site and localhost:8000) may call it. Each IP is limited to 4 requests a minute.
- `GET` on the Worker URL shows whether it is set up.

The site (`pages/test.html`, published on the `gh-pages` branch) calls the Worker when `AI_API` at the top of the page holds its URL. When `AI_API` is empty, the site falls back to opening Claude with the prompt. For testing, `localStorage.setItem("aispeak_api", "<worker url>")` in the browser console overrides it.

## O'zbekcha: sozlash (10 daqiqa)

### 1. AI kalitini oling (bittasini tanlang)

**A) OpenAI (pullik, lekin juda arzon)**
1. https://platform.openai.com ga kiring va ro'yxatdan o'ting.
2. Settings → Billing → kartani ulang va kamida $5 to'ldiring (OpenAI'da bepul API yo'q).
3. Settings → Limits → oylik limitni $5 qilib qo'ying, shunda ortiqcha pul ketmaydi.
4. API keys → **Create new secret key** → kalitni nusxalang (`sk-...`). Uni hech kimga yubormang.

Bitta to'liq mock test taxminan $0.002 turadi, ya'ni $5 ga 2000 dan ortiq test.

**B) Google Gemini (bepul, karta shart emas)**
1. https://aistudio.google.com ga Google akkaunt bilan kiring.
2. **Get API key** → **Create API key** → nusxalang.

Bepul tarifda kunlik so'rovlar soni cheklangan va Google ma'lumotlardan o'z modellarini yaxshilashda foydalanishi mumkin.

### 2. Cloudflare Worker yarating (bepul)
1. https://dash.cloudflare.com da ro'yxatdan o'ting.
2. Chap menyuda **Workers & Pages** → **Create** → **Start with Hello World** → nomi: `aispeak-api` → **Deploy**.
3. **Edit code** ni bosing, ichidagi hamma kodni o'chiring, `worker.js` faylining hammasini qo'ying → **Deploy**.
4. Worker sahifasida **Settings** → **Variables and Secrets** → **Add**:
   - Type: **Secret**
   - Name: `OPENAI_API_KEY` (Gemini bo'lsa `GEMINI_API_KEY`)
   - Value: 1-qadamdagi kalit
   - **Deploy** ni bosing.
5. Worker manzilini oching (masalan `https://aispeak-api.SIZNING-NOMINGIZ.workers.dev`). `"ok":true` chiqsa, hammasi tayyor.

### 3. Manzilni yuboring
Worker manzilini (kalitni emas!) Claude'ga yuboring. U manzilni saytga qo'yadi va avtomatik baholash yoqiladi.

Keyinroq provayderni almashtirish uchun saytni o'zgartirish shart emas: Worker'ga boshqa kalitni qo'shing va `PROVIDER` o'zgaruvchisini (`openai`, `gemini` yoki `groq`) yozing.
