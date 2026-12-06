import { SimliClient, LogLevel } from "https://esm.sh/simli-client@3.2.0";

const button = document.getElementById("activateSimliBtn");
const video = document.getElementById("simliVideo");
const audio = document.getElementById("simliAudio");
const stage = document.getElementById("avatarStage");
const status = document.getElementById("avatarState");
let client = null;
let starting = false;


async function decodeAndResampleTo16k(base64Audio) {
  const binary = atob(base64Audio);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  const sourceContext = new AudioContextCtor();
  const decoded = await sourceContext.decodeAudioData(bytes.buffer.slice(0));
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);
  const resampled = await offline.startRendering();
  await sourceContext.close();
  const floats = resampled.getChannelData(0);
  const pcm = new Uint8Array(floats.length * 2);
  const view = new DataView(pcm.buffer);
  for (let i = 0; i < floats.length; i++) {
    const sample = Math.max(-1, Math.min(1, floats[i]));
    view.setInt16(i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return pcm;
}

window.kylaSimliActive = false;
window.kylaSimliSpeak = async (text) => {
  if (!client || !window.kylaSimliActive) throw new Error("Live avatar is not connected.");
  const response = await fetch("https://kyla-voice-backend.onrender.com/simli/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.audio) throw new Error(data.detail || "Kyla speech audio could not be generated.");
  const pcm = await decodeAndResampleTo16k(data.audio);
  const chunkBytes = 6000; // 3000 mono PCM16 samples, 187.5 ms at 16 kHz
  for (let offset = 0; offset < pcm.length; offset += chunkBytes) {
    client.sendAudioData(pcm.slice(offset, Math.min(offset + chunkBytes, pcm.length)));
  }
};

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
    client.on("error", (message) => { console.error("Simli avatar:", message); if (status) status.textContent = "Avatar error: " + message; });
    client.on("startup_error", (message) => { console.error("Simli startup:", message); if (status) status.textContent = "Connecting: " + message; });
    await client.start();
    stage?.classList.add("simli-active");
    window.kylaSimliActive = true;
    if (status) status.textContent = "Live avatar connected";
    button.textContent = "Live Avatar Connected";
  } catch (error) {
    console.error("Could not activate Simli avatar", error);
    if (status) status.textContent = "Live avatar connection failed";
    button.disabled = false;
    button.textContent = "Retry Live Avatar";
    if (client) { try { await client.stop(); } catch {} }
    client = null;
  } finally {
    starting = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (client) client.stop().catch(() => {});
});
