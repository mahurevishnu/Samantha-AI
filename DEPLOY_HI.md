# Samantha AI Ultimate v2.0 — Deploy guide

## 1. ZIP और GitHub
1. `SamanthaAI_Ultimate_v2.0.zip` extract करें।
2. Extract हुए `SamanthaAI_Ultimate_v2.0` folder के अंदर जाएँ।
3. उसके अंदर की सभी files/folders को GitHub repository की root में upload करें। `public`, `functions`, `docs`, `package.json`, `wrangler.toml` सीधे repository root पर होने चाहिए।

## 2. Cloudflare Pages
1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. GitHub repository चुनें।
3. Framework preset: `None`.
4. Build command खाली रखें।
5. Build output directory: `public`.
6. Deploy करें।

## 3. Server-side secrets
Pages project → Settings → Variables and Secrets में Production और Preview environments के लिए आवश्यक values जोड़ें:
- `SAMANTHA_ACCESS_CODE` — अपना मजबूत निजी access code (Secret, आवश्यक)
- `OPENAI_API_KEY` — OpenAI API key (Secret; OpenAI-compatible provider के लिए)
- `OPENAI_BASE_URL` — वैकल्पिक; default OpenAI API base
- `OPENAI_MODEL` — वैकल्पिक; default `gpt-4o-mini`. Image समझने के लिए vision-capable model चुनें।
- `GEMINI_API_KEY` — Gemini API key (Secret; वैकल्पिक)
- `GEMINI_MODEL` — वैकल्पिक; default `gemini-2.5-flash`

कम-से-कम एक provider key और access code configure करें। फिर नया deployment करें। Browser में Samantha Settings खोलें और वही `SAMANTHA_ACCESS_CODE` डालें।

## 4. Test
- `https://YOUR-SITE/api/health` खोलें। यह केवल configured flags और capabilities दिखाता है, secret values नहीं।
- Chat text भेजें।
- Memory में एक non-sensitive preference जोड़ें और AI से उसी preference के अनुसार उत्तर माँगें।
- Plan mode चालू करके किसी task की योजना माँगें।
- Vision-capable model और provider key configured होने पर JPG/PNG/WebP image attach करके पूछें।
- TXT/MD/CSV/JSON/HTML/LOG file attach करके सवाल पूछें।
- Chat export बटन जाँचें।

## 5. Cost control
Provider API usage पर शुल्क लग सकता है। Provider dashboard में spending limits/alerts सेट करें। बड़े images या बहुत लंबी conversations से बचें।

## 6. Android packaging (development computer आवश्यक)
1. Node.js LTS और Android Studio install करें।
2. Project root में `npm install`
3. `npx cap add android` (केवल पहली बार)
4. `npx cap sync android`
5. `npx cap open android`
6. Android Studio से emulator/phone पर test करें और signed build बनाएँ।

यह केवल Android shell है। Native background microphone, wake word, notifications और device actions के लिए अलग native plugins, code और permissions चाहिए।

## Security note
Shared access code prototype gate है, real user authentication नहीं। Public launch से पहले proper per-user authentication, rate limiting, monitoring, quotas, data retention/deletion controls और privacy/security review जरूरी हैं। API keys को कभी GitHub या client files में न रखें।
