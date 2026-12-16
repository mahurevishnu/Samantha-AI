# Merge Notes

- Future Edition v1 is the base architecture and deployment layout.
- Hybrid v0.3's voice selection and stop-speaking controls were integrated into the Future Edition UI.
- The older v0.3 `/api/chat` was not copied over because it would replace the newer access-code protected OpenAI/Gemini router.
- Duplicate root-level frontend files from v0.3 were not retained; the single active frontend lives under `public/`.
- No API keys or access codes are embedded in this ZIP.
