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
from fastapi import HTTPException
from pipecat.runner.run import app
import aiohttp

@app.post("/simli/session")
async def create_simli_session():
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


if __name__ == "__main__":
    from pipecat.runner.run import main
    main()
