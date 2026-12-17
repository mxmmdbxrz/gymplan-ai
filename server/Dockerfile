# Workout RPG AI server. Build: docker build -t workout-rpg-ai server
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
ENV NODE_ENV=production PORT=8787
EXPOSE 8787
# Secrets (ANTHROPIC_API_KEY, APP_KEY, ADMIN_KEY) come from the host's environment settings, never from the image.
CMD ["npx", "tsx", "src/index.ts"]
