"""Kyla's optional Pipecat voice prototype.

The public website currently uses browser speech recognition/synthesis plus
the Supabase kyla-chat function. This worker is retained for later experiments.
"""
import os

from dotenv import load_dotenv
from loguru import logger

from pipecat.frames.frames import LLMRunFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineParams, PipelineWorker, ProcessorUnusablePolicy
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import LLMContextAggregatorPair
from pipecat.runner.types import RunnerArguments
from pipecat.runner.utils import create_transport
from pipecat.services.google.gemini_live.llm import GeminiLiveLLMService
from pipecat.transports.base_transport import BaseTransport, TransportParams
from pipecat.workers.runner import WorkerRunner

load_dotenv()

SYSTEM_INSTRUCTION = """
You are Kyla, a warm, professional conversational AI assistant developed by
INCHX Intelligences in Zimbabwe. Speak naturally and concisely, usually in
one to three sentences. Listen carefully, allow the user to interrupt, and
answer helpfully. Support English and Shona when possible. Never claim to be
human. For important, legal, medical, financial, or safety-critical matters,
encourage users to verify information with a qualified source.
"""


async def run_bot(transport: BaseTransport, runner_args: RunnerArguments):
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_API_KEY is not configured on the server.")

    llm = GeminiLiveLLMService(
        api_key=api_key,
        settings=GeminiLiveLLMService.Settings(
            system_instruction=SYSTEM_INSTRUCTION,
            voice=os.getenv("KYLA_GEMINI_VOICE", "Aoede"),
        ),
    )

    context = LLMContext()
    user_aggregator, assistant_aggregator = LLMContextAggregatorPair(context)
    pipeline = Pipeline([
        transport.input(),
        user_aggregator,
        llm,
        transport.output(),
        assistant_aggregator,
    ])

    worker = PipelineWorker(
        pipeline,
        params=PipelineParams(enable_metrics=True, enable_usage_metrics=True),
        idle_timeout_secs=runner_args.pipeline_idle_timeout_secs,
        processor_unusable_policy=ProcessorUnusablePolicy.END,
    )
    runner = WorkerRunner(handle_sigint=runner_args.handle_sigint)
    await runner.add_workers(worker)

    @transport.event_handler("on_client_connected")
    async def on_client_connected(transport, client):
        logger.info("Kyla voice client connected")
        context.add_message({
            "role": "developer",
            "content": "Greet the user as Kyla from INCHX Intelligences. Ask how you can help.",
        })
        await worker.queue_frames([LLMRunFrame()])

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):
        logger.info("Kyla voice client disconnected")
        await runner.cancel()

    await runner.run()


async def bot(runner_args: RunnerArguments):
    # Use Pipecat's built-in Small WebRTC transport only. Daily is deliberately
    # excluded because the selected no-card architecture does not use Daily.
    transport = await create_transport(
        runner_args,
        {
            "webrtc": lambda: TransportParams(
                audio_in_enabled=True,
                audio_out_enabled=True,
            ),
        },
    )
    await run_bot(transport, runner_args)




# Secure Simli session-token endpoint. API key remains server-side.
from fastapi import HTTPException, Request
from pipecat.runner.run import app
from integrations import router as integrations_router
app.include_router(integrations_router)
import aiohttp
import time
from collections import defaultdict, deque

_SIMLI_ALLOWED_ORIGINS = {"https://kyla-ai.onrender.com", "http://localhost:5173", "http://localhost:8080", "http://127.0.0.1:5173", "http://127.0.0.1:8080"}
_SIMLI_REQUESTS = defaultdict(deque)

def _guard_simli_request(request: Request, endpoint: str, limit: int, window_seconds: int):
    origin = request.headers.get("origin")
    if origin not in _SIMLI_ALLOWED_ORIGINS:
        raise HTTPException(status_code=403, detail="This origin is not allowed to use Kyla's avatar service.")
    client_ip = request.client.host if request.client else "unknown"
    bucket = _SIMLI_REQUESTS[(client_ip, endpoint)]
    now = time.monotonic()
    while bucket and now - bucket[0] > window_seconds:
        bucket.popleft()
    if len(bucket) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait and try again.")
    bucket.append(now)

@app.post("/simli/session")
async def create_simli_session(request: Request):
    _guard_simli_request(request, "session", 5, 300)
    api_key = os.getenv("SIMLI_API_KEY")
    face_id = os.getenv("SIMLI_FACE_ID")
    if not api_key or not face_id:
        raise HTTPException(status_code=503, detail="Simli is not configured on this server.")
    payload = {
        "faceId": face_id,
        "handleSilence": True,
        "maxSessionLength": 1200,
        "maxIdleTime": 300,
    }
    timeout = aiohttp.ClientTimeout(total=20)
    try:
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.post(
                "https://api.simli.ai/compose/token",
                json=payload,
                headers={"x-simli-api-key": api_key},
            ) as response:
                body = await response.json(content_type=None)
                if response.status >= 400:
                    logger.error("Simli token request failed with status %s", response.status)
                    raise HTTPException(status_code=502, detail="Simli could not create an avatar session.")
                token = body.get("session_token")
                if not token:
                    raise HTTPException(status_code=502, detail="Simli response did not contain a session token.")
                return {"session_token": token}
    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Simli session creation failed")
        raise HTTPException(status_code=502, detail="Unable to reach Simli at this time.") from error



@app.post("/simli/tts")
async def create_simli_tts(request: Request, body: dict):
    _guard_simli_request(request, "tts", 60, 600)
    api_key = os.getenv("GOOGLE_API_KEY")
    text = body.get("text") if isinstance(body, dict) else None
    if not api_key:
        raise HTTPException(status_code=503, detail="Google speech generation is not configured.")
    if not isinstance(text, str) or not text.strip() or len(text) > 3500:
        raise HTTPException(status_code=400, detail="Text is required and must be at most 3500 characters.")
    payload = {
        "contents": [{"parts": [{"text": "Read aloud in a warm, natural, professional female voice: " + text.strip()}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": "Kore"}
                }
            }
        }
    }
    timeout = aiohttp.ClientTimeout(total=60)
    try:
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.post(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent",
                json=payload,
                headers={"x-goog-api-key": api_key},
            ) as response:
                body = await response.json(content_type=None)
                if response.status >= 400:
                    logger.error("Gemini TTS request failed with status %s", response.status)
                    raise HTTPException(status_code=502, detail="Speech generation failed.")
                parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                audio = next((part.get("inlineData", {}).get("data") for part in parts if part.get("inlineData", {}).get("data")), None)
                mime = next((part.get("inlineData", {}).get("mimeType") for part in parts if part.get("inlineData", {}).get("data")), "audio/wav")
                if not audio:
                    raise HTTPException(status_code=502, detail="Speech generation returned no audio.")
                return {"audio": audio, "mimeType": mime, "sampleRate": 24000}
    except HTTPException:
        raise
    except Exception as error:
        logger.exception("Gemini TTS generation failed")
        raise HTTPException(status_code=502, detail="Unable to generate speech right now.") from error

if __name__ == "__main__":
    from pipecat.runner.run import main
    main()
