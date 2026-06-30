# ==========================================
# STAGE 1: Build the React Frontend
# ==========================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app

# Install frontend dependencies
COPY package*.json ./
RUN npm install

# Build static files
COPY . .
RUN npm run build

# ==========================================
# STAGE 2: Set up the Express Backend Runner
# ==========================================
FROM node:20-alpine AS backend-runner
WORKDIR /app

# Copy built frontend assets to serve statically
COPY --from=frontend-builder /app/dist ./dist

# Set up server files
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --omit=dev

# Copy server code
COPY server/ .

# Cloud Run defaults to exposing port 8080
EXPOSE 8080

# Run the Express server
CMD ["npm", "start"]
