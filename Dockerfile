# Use official Node.js runtime as the base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install backend dependencies
RUN cd backend && npm install

# Copy frontend source code
COPY frontend ./frontend

# Install frontend dependencies and build
RUN cd frontend && npm install && npm run build

# Install Playwright
RUN cd backend && npx playwright install --with-deps

# Copy backend source code
COPY backend ./backend

# Expose port
EXPOSE 5000

# Set environment variable
ENV NODE_ENV=production

# Start the application
CMD ["npm", "start"]
