# Kyla Supabase backend

## Function
`functions/kyla-chat/index.ts` provides a server-side chat endpoint using the Gemini API.

## Required setup before deployment
1. Link the local Supabase project using the Supabase CLI.
2. Set the secret: `supabase secrets set GEMINI_API_KEY=YOUR_KEY`
3. Deploy: `supabase functions deploy kyla-chat`
4. Configure the frontend with the Supabase project URL and publishable key.
5. Before public production, replace wildcard CORS with the deployed Kyla origin, add abuse prevention/rate limits, and consider requiring user authentication.

The function is intentionally not deployed from this repository alone; deployment requires project authorization and the API secret.
