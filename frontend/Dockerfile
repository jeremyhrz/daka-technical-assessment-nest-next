# Multi-Stage Build para Frontend (Next.js)

# STAGE 1 - Builder
FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# STAGE 2 - Production Server
FROM node:20-slim AS runner
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

# Usuario no-root
USER node

EXPOSE 3000
CMD ["npm", "start"]
