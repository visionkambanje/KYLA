# Kyla Supabase connection

Kyla's browser UI calls the deployed Supabase Edge Function:
- Project: rrupwrfqpvwjowezcqic
- Function: kyla-chat
- URL: https://rrupwrfqpvwjowezcqic.supabase.co/functions/v1/kyla-chat
- JWT verification: enabled
- Browser uses the public anon key. This is intended for frontend use; never put the Gemini API key in app.js.

## Required final configuration
1. Open Supabase Dashboard: https://supabase.com/dashboard/project/rrupwrfqpvwjowezcqic/functions
2. Open Edge Functions > Secrets (or the project secrets page).
3. Add a secret named GEMINI_API_KEY with your key from Google AI Studio: https://aistudio.google.com/apikey
4. Save the secret. The deployed function reads it from Deno.env.
5. Open KYLA site and send a test message. If the response reports AI service not configured, the secret is not yet set. If it reports a model/key access error, check Google AI Studio key and model availability.

The function currently targets Gemini 3.5 Flash-Lite through the GenerateContent endpoint. Check current Google model access and availability if it returns a model error.
