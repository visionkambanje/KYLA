import { SimliClient, LogLevel } from "https://esm.sh/simli-client@3.2.0";

const button = document.getElementById("activateSimliBtn");
const video = document.getElementById("simliVideo");
const audio = document.getElementById("simliAudio");
const stage = document.getElementById("avatarStage");
const status = document.getElementById("avatarState");
let client = null;
let starting = false;

button?.addEventListener("click", async () => {
  if (starting || client) return;
  starting = true;
  button.disabled = true;
  button.textContent = "Connecting live avatar…";
  if (status) status.textContent = "Connecting to Simli";
  try {
    const response = await fetch("https://kyla-voice-backend.onrender.com/simli/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.session_token !== "string") {
      throw new Error(data.detail || "Could not create a Simli session.");
    }

    client = new SimliClient(
      data.session_token,
      video,
      audio,
      null,
      LogLevel.INFO,
      "livekit"
    );
    client.on("speaking", () => { if (status) status.textContent = "Kyla avatar is speaking"; });
    client.on("silent", () => { if (status) status.textContent = "Live avatar connected"; });
    client.on("error", (message) => console.warn("Simli avatar:", message));
    await client.start();
    stage?.classList.add("simli-active");
    if (status) status.textContent = "Live avatar connected";
    button.textContent = "Live Avatar Connected";
  } catch (error) {
    console.error("Could not activate Simli avatar", error);
    if (status) status.textContent = "Live avatar connection failed";
    button.disabled = false;
    button.textContent = "Retry Live Avatar";
    client = null;
  } finally {
    starting = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (client) client.stop().catch(() => {});
});
