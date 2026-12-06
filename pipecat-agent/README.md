# Kyla Pipecat voice agent

Kyla uses Pipecat with Daily for browser audio transport and Google Gemini Live
for realtime speech-to-speech responses.

## Required environment variables

- `DAILY_API_KEY` — Daily dashboard API key. Pipecat's runner uses it to create
  temporary rooms and meeting tokens for browser sessions.
- `GOOGLE_API_KEY` — Google AI Studio API key for Gemini Live.
- `KYLA_GEMINI_VOICE` — optional Gemini voice; defaults to `Aoede`.

Set secrets in the hosting provider's private environment settings. Never
commit real keys to this repository.

## Run locally

From this directory, install the project dependencies with Python 3.11 or 3.12:

```bash
pip install .
python bot.py --host 0.0.0.0 --port 7860 --transport daily
```

The Pipecat runner exposes `POST /start`. The browser requests the Daily
transport; the runner creates a Daily room and token using `DAILY_API_KEY`.

## Deployment

The Dockerfile is configured for Render and binds to the platform-provided
`PORT`. Configure both `DAILY_API_KEY` and `GOOGLE_API_KEY` before testing a
live call.

Daily provides managed WebRTC media infrastructure. Google Gemini Live API
usage may consume quota or incur charges depending on the Google account.

## Current scope

The voice session is separate from the existing Supabase text chat history.
Authentication, usage limits, conversation persistence, and production
multi-session monitoring remain future hardening tasks.
