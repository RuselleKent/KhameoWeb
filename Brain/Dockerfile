# KHAMEO Brain image. Build: docker build -t khameo-brain .   Run: docker run --env-file .env -p 8001:8001 khameo-brain
FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8001

WORKDIR /brain

# LibreOffice draws PowerPoint slides (app/documents/images.py). The fonts match Calibri, Cambria, Arial and
# Times, so slides keep their layout.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libreoffice-impress \
       fonts-crosextra-carlito fonts-crosextra-caladea fonts-liberation fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

# Run as a normal user, not root.
RUN useradd --create-home brain
USER brain

EXPOSE 8001
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers"]