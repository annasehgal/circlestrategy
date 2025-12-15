# took some help online how to build it due to react complexity and mix of Dockerfile provided in sudoku project example
# =========================
# 1) Build frontend (Vite)
# =========================
FROM node:20-alpine AS frontend_build

WORKDIR /frontend

COPY circlestrategy-frontend/package*.json ./
RUN npm ci

COPY circlestrategy-frontend/ ./
RUN npm run build


# =========================
# 2) Runtime: Python + Nginx
# =========================
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install nginx
RUN apt-get update \
  && apt-get install -y --no-install-recommends nginx ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Python deps
COPY circlestrategy/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

# Backend code
COPY circlestrategy/ /app/

# Frontend build -> nginx web root
COPY --from=frontend_build /frontend/dist/ /usr/share/nginx/html/

# Put your FULL nginx.conf in the right place
COPY circlestrategy/nginx.conf /etc/nginx/nginx.conf

# Make entry script executable
RUN chmod +x /app/docker_run_server.sh

EXPOSE 80

ENTRYPOINT ["/app/docker_run_server.sh"]