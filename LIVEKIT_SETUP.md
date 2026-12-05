# Kyla Live Conversation — LiveKit setup

Kyla's WebRTC client joins a LiveKit room and publishes the visitor microphone. The current repository's Gemini chat backend remains the fallback.

## Required configuration
1. Create a LiveKit Cloud project at https://cloud.livekit.io/ (or configure your own LiveKit server).
2. Copy the project WebSocket URL, API key, and API secret.
3. In Supabase Dashboard → Edge Functions → Secrets, set:
   - LIVEKIT_URL
   - LIVEKIT_API_KEY
   - LIVEKIT_API_SECRET
4. Deploy the function in `supabase/functions/kyla-livekit-token/index.ts` named `kyla-livekit-token` with JWT verification enabled.
5. Deploy a LiveKit Agents worker into LiveKit Cloud and configure it with the Gemini Live API (or an STT/LLM/TTS pipeline). The visitor will connect to a room, but audio conversation will not work until an AI agent joins and subscribes to the room.
6. Test using HTTPS and allow microphone permission in the browser.

## Security
- LiveKit API secret belongs only in Supabase Edge Function secrets / agent server environment.
- Never add the LiveKit API secret to frontend code or GitHub.
- The function relies on Supabase JWT verification; do not disable it.
- Use a production auth policy and rate limits before allowing public access.

## Official docs
- https://docs.livekit.io/agents/integrations/google/
- https://docs.livekit.io/agents/models/realtime/gemini/
