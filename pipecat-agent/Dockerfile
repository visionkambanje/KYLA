FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860

WORKDIR /app
COPY pyproject.toml ./
RUN pip install --no-cache-dir .
COPY bot.py ./

EXPOSE 7860
CMD ["python", "bot.py", "--host", "0.0.0.0", "--port", "7860", "--transport", "webrtc"]
