// Kyla chat API — Supabase Edge Function (Deno)
// Set GEMINI_API_KEY as a Supabase Function secret. Never expose it in browser code.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // Restrict to your deployed domain before production.
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
  try {
    const body = await req.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    if (!message || message.length > 4000) return new Response(JSON.stringify({ error: "Message must be between 1 and 4000 characters." }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return new Response(JSON.stringify({ error: "AI service is not configured yet. Add GEMINI_API_KEY to Supabase Function secrets." }), {
      status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
    const contents = [
      ...history.filter((item: any) => item && ["user", "model"].includes(item.role) && typeof item.text === "string")
        .map((item: any) => ({ role: item.role, parts: [{ text: item.text.slice(0, 4000) }] })),
      { role: "user", parts: [{ text: message }] },
    ];
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Kyla, a warm, clear, professional AI assistant developed by INCHX Intelligences. Be conversational, helpful, and honest about your capabilities. Do not claim to be human. Support Zimbabwean context when relevant. Reply in Shona when the user speaks Shona or asks for Shona; otherwise use natural, clear English. For voice conversations, use short, natural sentences and avoid long lists unless requested." }] },
        contents,
        generationConfig: { maxOutputTokens: 700 },
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini request failed", response.status, data?.error?.message);
      return new Response(JSON.stringify({ error: "The AI service could not complete the request. Check model access and API configuration." }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const reply = data?.candidates?.[0]?.content?.parts?.map((part: any) => part.text || "").join("").trim();
    if (!reply) return new Response(JSON.stringify({ error: "The AI returned an empty response." }), {
      status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
    return new Response(JSON.stringify({ reply }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("Kyla function error", error);
    return new Response(JSON.stringify({ error: "Unexpected server error." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});