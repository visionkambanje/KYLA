# Kyla Pipecat voice agent

This is a server-side realtime voice agent implementation intended to replace
Kyla's former LiveKit agent path. It uses Pipecat's Small WebRTC transport
for browser audio and Google's Gemini Live service for speech-to-speech.

## Run

1. Set `GOOGLE_API_KEY` in your environment (never commit the secret).
2. Install dependencies with Python 3.11 or 3.12: `pip install .`
3. Start the runner: `python bot.py --host 0.0.0.0 --port 7860 --transport webrtc`
4. Pipecat runner's start API is `POST /start`. The client requests `transport: "webrtc"`.

## Deploy

Build this directory as a Docker image on a hosting platform that supports
persistent web services and WebRTC UDP traffic. Set `GOOGLE_API_KEY` and
`KYLA_GEMINI_VOICE` in the host's secret/environment settings.

The framework and transport are open source; Gemini Live model usage may
consume Google AI API quota or incur charges. A working live session also
depends on hosting/network WebRTC reachability (including ICE/TURN as needed).

## Current scope

This backend provides a realtime voice pipeline and a greeting. It does not
yet connect voice transcripts to the existing Supabase chat history, add user
authentication, or offer production multi-session scaling.
