# Kyla Pipecat prototype (optional / not used by the current website)

The current Kyla website uses browser speech recognition and browser speech
synthesis for turn-by-turn voice conversations. Its AI replies are handled by
the existing Supabase `kyla-chat` Edge Function, which calls Gemini's standard
GenerateContent API.

**The website no longer calls this Pipecat service.** This directory is retained
as an experimental realtime-voice prototype. Its previous Daily + Gemini Live
configuration is not required for Kyla's current browser voice experience and
may fail when Daily requires a payment method or Gemini Live rejects the API
request location.

## Current website voice flow

1. Chrome captures the user's speech using the browser Speech Recognition API.
2. The website sends the recognized text to the Supabase `kyla-chat` function.
3. Gemini returns a text response through the standard GenerateContent API.
4. The browser speaks the response using Speech Synthesis, then listens again.

No Daily account, Daily API key, or Gemini Live connection is needed for this
flow. Speech recognition availability depends on the browser and its speech
service; typed chat remains available as a fallback.

## Experimental Pipecat backend

The Dockerfile and Python agent remain for future experimentation. Do not
treat the Render Pipecat service as a dependency of the current website.
Secrets must remain in the hosting provider's private environment settings.
Never commit API keys to this repository.
