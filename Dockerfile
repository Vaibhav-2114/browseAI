FROM mcr.microsoft.com/playwright/python:v1.56.0-noble

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    VAIBHAV_BROWSER_HEADLESS=true \
    VAIBHAV_HOST=0.0.0.0 \
    VAIBHAV_PORT=8000

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && python -m playwright install chromium

COPY . .

EXPOSE 8000
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]

