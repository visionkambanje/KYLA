# Kyla LiveKit Agent

This worker joins the LiveKit room as the AI participant and handles realtime speech.

## Environment secrets

Configure these in the agent host secret manager (never commit secrets):

- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`

Optional settings:

- `KYLA_REALTIME_MODEL` (default `google/gemini-3.8-live`)
- `KYLA_VOICE` (default `Puck`)

The agent uses LiveKit Inference for Gemini Live. LiveKit Inference may charge for model usage; check current pricing and usage limits before enabling it publicly.

## Run locally

Python 3.10+ recommended.

```bash
cd livekit-agent
python -m venv .venv
source .venv/bin/activate
pip install -e .
cp .env.example .env.local
# Edit .env.local with your LiveKit credentials
python agent.py dev
```

## Deploy to LiveKit Cloud

1. Install the LiveKit CLI and authenticate: `lk cloud auth`.
2. From this folder, follow the current LiveKit Agents deployment flow in the official docs: https://docs.livekit.io/agents/ops/deployment/
3. Configure the three LiveKit credentials as deployment secrets.
4. Deploy the worker and ensure the agent name is `kyla`.
5. Open the Kyla web app over HTTPS, click **Start Live Conversation**, allow microphone access, and speak.

## Architecture

Browser (WebRTC mic/audio) → LiveKit room → Kyla agent worker → Gemini Live through LiveKit Inference.
The Supabase `kyla-livekit-token` Edge Function issues temporary participant tokens to the browser.
