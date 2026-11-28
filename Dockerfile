# Multi-stage lightweight Dockerfile for Maata Chalu
FROM node:22-alpine

# Set working directory
WORKDIR /app

# Copy package descriptors
COPY package.json ./

# Copy all application files
COPY . .

# Expose web application port
EXPOSE 3000

# Set environment defaults (can be overridden)
ENV PORT=3000
ENV NODE_ENV=production

# Start unified server with zero dependencies
CMD ["node", "server.js"]
