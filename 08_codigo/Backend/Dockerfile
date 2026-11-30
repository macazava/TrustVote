FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --create-home appuser

COPY --chown=appuser:appuser main.py .
COPY --chown=appuser:appuser app ./app
# Migrações do esquema: cada instância da API aplica-as ao arrancar (app/migracoes.py)
COPY --chown=appuser:appuser basedados/migracoes ./basedados/migracoes

USER appuser

# Porta interna da API na rede do Docker (o nginx fala com servidor1/2:8080).
EXPOSE 8080

CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${APP_PORT:-8080}"]
