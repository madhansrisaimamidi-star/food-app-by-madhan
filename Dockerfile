# ==============================================================================
# FoodieExpress Node.js Express Backend Dockerfile
# Optimized for free cloud hosting (Render, Railway, Koyeb, Fly.io)
# ==============================================================================

FROM node:20-alpine
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application source code
COPY . .

# Environment Defaults
ENV PORT=5000
ENV NODE_ENV=production

EXPOSE 5000

# Start Node.js Express server
CMD ["node", "server/server.js"]
