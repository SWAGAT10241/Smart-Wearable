FROM python:3.12-slim AS builder

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

COPY analytics ./analytics
COPY tests ./tests
ENV PYTHONPATH=/app:/install/lib/python3.12/site-packages
RUN python -m unittest discover -s tests -v

FROM python:3.12-slim AS runner

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app
RUN groupadd --system app \
    && useradd --system --gid app --no-create-home app

COPY --from=builder /install /usr/local
COPY analytics ./analytics

USER app

CMD ["python", "-m", "analytics.worker"]
