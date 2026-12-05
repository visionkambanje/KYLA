import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { AccessToken } from "npm:livekit-server-sdk@2.13.3";
import { RoomAgentDispatch, RoomConfiguration } from "npm:@livekit/protocol";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST required" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
  const livekitUrl = Deno.env.get("LIVEKIT_URL");
  if (!apiKey || !apiSecret || !livekitUrl) {
    return new Response(JSON.stringify({
      error: "LiveKit is not configured. Set LIVEKIT_API_KEY, LIVEKIT_API_SECRET, and LIVEKIT_URL in Supabase Edge Function secrets.",
    }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  try {
    const roomName = "kyla-" + crypto.randomUUID();
    const identity = "visitor-" + crypto.randomUUID().slice(0, 8);
    const token = new AccessToken(apiKey, apiSecret, {
      identity,
      name: "Kyla visitor",
      ttl: "10m",
    });
    token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
    // Dispatch the named Kyla worker when the visitor creates the room.
    token.roomConfig = new RoomConfiguration({
      agents: [new RoomAgentDispatch({ agentName: "kyla" })],
    });
    const jwt = await token.toJwt();
    return new Response(JSON.stringify({ token: jwt, roomName, livekitUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Token generation failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});