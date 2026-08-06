# Container image for hosts that build from a Dockerfile (Fly.io, Railway,
# Cloud Run, etc.). Render uses render.yaml instead and doesn't need this.
FROM node:22-slim

WORKDIR /app

# Build tools in case better-sqlite3 has to compile from source (it usually
# downloads a prebuilt binary, but slim images may fall back to a build).
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
# The app honours $PORT; hosts inject it. 3000 is the local default.
EXPOSE 3000

CMD ["npm", "start"]
