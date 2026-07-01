# --- Etapa 1: build ---
FROM node:20-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# --- Etapa 2: producción ---
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev

COPY --from=build /app/dist ./dist

# Cloud Run inyecta PORT automáticamente (default 8080)
EXPOSE 8080

CMD ["node", "dist/server.cjs"]
