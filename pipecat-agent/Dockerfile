FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app
COPY pyproject.toml ./
RUN pip install --no-cache-dir .
COPY bot.py ./
COPY integrations.py ./

EXPOSE 10000
CMD ["sh", "-c", "python bot.py --host 0.0.0.0 --port ${PORT:-10000} --transport webrtc"]
