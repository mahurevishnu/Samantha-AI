# Samantha AI Ultimate — Architecture v2.0

## Product target
एक Samantha अनुभव: Web PWA + Android shell + Cloud API. Intelligence को model size तक सीमित न मानें; routing, context, memory, privacy, tools और reliability भी महत्वपूर्ण हैं।

## Current architecture

```text
Web PWA / Capacitor Android shell
  Chat · Browser voice · Image/file picker · Plan mode · Memory UI
       |
       v
Cloudflare Pages Functions
  Access-code gate · input validation · request-size checks
       |
       v
Provider adapters
  OpenAI-compatible Chat Completions / Gemini generateContent
       |
       v
Cloud LLM
```

## v2.0 implemented
- Responsive PWA chat interface and service-worker cache.
- Browser local chat history and JSON export.
- Opt-in local memory list: add, view, delete all or individual items.
- Local memory context is sent to the backend with chat requests.
- Plan mode adds planning instructions to the model system prompt.
- Text file attachments: TXT, MD, CSV, JSON, HTML, LOG; contents are added to the user message.
- Image attachment transport for JPG/PNG/WebP to compatible vision-capable OpenAI-style or Gemini models.
- Browser speech recognition and speech synthesis, voice selection and stop.
- OpenAI-compatible and Gemini provider adapters; keys remain server-side.
- `/api/health` reports configuration flags and declared capability/limitation status.
- Capacitor Android packaging scaffold.

## Explicitly not implemented
- No true autonomous agent executor or external action tool registry.
- No actual on-device LLM or offline neural inference; offline fallback is rule-based.
- No authenticated encrypted cloud memory or cross-device synchronization.
- No PDF/DOCX/XLSX parsing or OCR pipeline.
- No native Android actions, background wake word, notifications, SMS/call/calendar control.
- No production-grade account authentication, per-user quotas, rate limiting or audit system.

## Security and privacy boundaries
- API keys are Cloudflare server secrets and never sent to client JavaScript.
- Shared access code is a temporary single-secret gate, not identity authentication.
- Browser localStorage is not secure storage. Local memory is transmitted to the AI provider as request context.
- Image and text attachments are sent to the configured AI provider when submitted.
- Do not store passwords, OTPs, financial credentials or highly sensitive information in local memory.
- Production needs authenticated users, rate limiting, usage caps, data retention controls, observability, abuse prevention and a security review.

## Roadmap
1. Production identity, per-user auth, quotas, rate limiting and audit logs.
2. Encrypted cloud memory with user-controlled export/delete and multi-device sync.
3. Allowlisted read-only tools first; confirmation for all write actions.
4. PDF/document parsing and OCR.
5. Native Android speech, notifications, share intents and permissioned app integrations.
6. Benchmark a real local LLM on target hardware and implement offline routing only after device testing.
7. Full threat model, privacy review, monitoring, backups and recovery.
