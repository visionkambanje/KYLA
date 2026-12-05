# syntax=docker/dockerfile:1
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN apt-get update && apt-get install -y --no-install-recommends gcc g++ python3-dev libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/* \
    && adduser --disabled-password --gecos "" --home /home/kyla --shell /usr/sbin/nologin --uid 10001 kyla

WORKDIR /app
COPY pyproject.toml ./
RUN python -m pip install --no-cache-dir .

COPY agent.py ./
RUN python -m livekit.agents download-files

USER kyla
ENTRYPOINT ["python", "agent.py"]
CMD ["start"]
