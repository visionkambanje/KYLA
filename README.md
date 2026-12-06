# KYLA — INCHX Intelligences

Kyla is a browser-based conversational digital human for INCHX Intelligences.

## Current features
- Responsive chat UI with an illustrated CSS avatar
- Supabase `kyla-chat` function for text conversation
- Browser speech input and spoken replies where supported
- Pipecat realtime voice backend using WebRTC + Google Gemini Live (new migration branch)

## Frontend
Serve the static project with a web server, then open its URL. The app currently reads
`window.KYLA_PIPECAT_SERVER_URL` to find the voice service. Set this to the deployed
Pipecat agent's HTTPS origin before testing live voice. The URL must be public and
WebRTC signaling/media reachability must work.

## Pipecat voice backend
The backend is in `pipecat-agent/`.

- Python 3.11 or 3.12
- Install: `pip install .` from `pipecat-agent/`
- Start: `python bot.py --host 0.0.0.0 --port 7860 --transport webrtc`
- Required server secret: `GOOGLE_API_KEY`
- Optional voice setting: `KYLA_GEMINI_VOICE` (default Aoede)

See `pipecat-agent/README.md` and `.env.example`. Do not commit actual secrets.
The Pipecat framework/Small WebRTC transport are open source; Google Gemini Live
API usage may be subject to API quota or charges.

## Limitations / next steps
- The Pipecat service must still be hosted and its URL configured in the frontend.
- This first voice pipeline does not yet persist voice transcripts to Supabase.
- Hosting needs public HTTPS and WebRTC ICE/TURN configuration for reliable reachability.
- Run a credentialed end-to-end browser voice test after deployment.
- Production auth, rate limits, observability, and multi-session scaling remain future work.
