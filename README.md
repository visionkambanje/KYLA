# KYLA — INCHX Intelligences

Kyla is a browser-based conversational digital-human project.

## Current prototype
- Responsive chat interface
- CSS-styled avatar placeholder
- Browser speech synthesis for spoken replies
- Browser speech recognition where supported
- Demo reply logic (not connected to an AI model yet)
- Voice selection settings

## Run locally
Serve this directory using any static web server. For example:
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Roadmap
1. Connect a secure backend and language-model API (never expose API keys in frontend code).
2. Add realtime audio conversation.
3. Replace the CSS avatar with a licensed or original animated digital-human asset.
4. Integrate facial animation and lip synchronization.
5. Add optional memory, user accounts, and language settings.
6. Deploy and configure domain.

## Important
This is an early prototype. Replies are scripted demo responses, not live AI. Voice functions depend on browser support and browser-provided voices.
