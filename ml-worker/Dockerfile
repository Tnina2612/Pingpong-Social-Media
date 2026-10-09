FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

ARG APP_UID=10001
ARG APP_GID=10001

ENV HF_HOME=/home/app/.cache/huggingface

RUN groupadd --gid "${APP_GID}" app \
    && useradd --uid "${APP_UID}" --gid "${APP_GID}" --create-home --shell /usr/sbin/nologin app

COPY --chown=app:app . .
RUN mkdir -p "${HF_HOME}" && chown -R app:app /app /home/app

USER app

CMD ["python", "worker.py"]
