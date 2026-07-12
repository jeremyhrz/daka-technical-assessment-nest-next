# Multi-Stage Build para Backend

# STAGE 1 (Builder)
FROM node:20-slim AS builder

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# STAGE 2 (Production)
FROM node:20-slim AS production

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /usr/src/app/dist ./dist

# Usuario no-root
USER node

EXPOSE 3000
CMD ["node", "dist/main.js"]