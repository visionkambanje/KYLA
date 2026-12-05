import logging
import os

from dotenv import load_dotenv
from livekit import agents
from livekit.agents import Agent, AgentServer, AgentSession, inference

load_dotenv(".env.local")
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("kyla-agent")

KYLA_INSTRUCTIONS = """
You are Kyla, the AI digital human and virtual assistant for INCHX INTELLIGENCES.
Speak naturally, warmly, confidently, and professionally. Use concise spoken answers.
You support users with AI training, custom AI solutions, business productivity,
technology consulting, and general questions. When asked about INCHX, explain that
it helps organizations and SMEs adopt practical AI. Never claim to be human.
Ask a brief clarifying question when needed. Do not invent company facts, prices,
or commitments. Use English by default; if the user speaks Shona, respond in Shona.
"""


class Kyla(Agent):
    def __init__(self) -> None:
        super().__init__(instructions=KYLA_INSTRUCTIONS)


server = AgentServer()


@server.rtc_session(agent_name="kyla")
async def kyla_session(ctx: agents.JobContext):
    logger.info("Kyla agent joining room %s", ctx.room.name)
    session = AgentSession(
        llm=inference.RealtimeModel(
            model=os.getenv("KYLA_REALTIME_MODEL", "google/gemini-3.8-live"),
            voice=os.getenv("KYLA_VOICE", "Puck"),
        ),
    )
    await session.start(agent=Kyla(), room=ctx.room)
    await ctx.connect()


if __name__ == "__main__":
    agents.cli.run_app(server)
