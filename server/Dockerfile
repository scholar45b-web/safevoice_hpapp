# SafeVoice server for a laptop test run (docker compose up). Not hardened for public hosting.
FROM node:22-bookworm
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV PORT=4000 UPLOAD_DIR=/data/uploads
EXPOSE 4000
# Every start: apply new migrations and the fixed demo accounts (safe to repeat), then serve.
CMD ["sh", "-c", "npx tsx src/seed.ts && npx tsx src/index.ts"]
