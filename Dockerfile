# Use official Node.js runtime as the base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy everything first
COPY . .

# Debug: Check what was copied
RUN echo "=== Root directory contents ===" && ls -la
RUN echo "=== Frontend directory contents ===" && ls -la frontend/
RUN echo "=== Frontend public directory ===" && ls -la frontend/public/ || echo "No public directory found"
RUN echo "=== Looking for index.html ===" && find . -name "index.html" -type f

# Install backend dependencies
RUN cd backend && npm install

# Install frontend dependencies and build
RUN cd frontend && npm install && npm run build

# Install Playwright
RUN cd backend && npx playwright install --with-deps

# Expose port
EXPOSE 5000

# Set environment variable
ENV NODE_ENV=production

# Start the application
CMD ["npm", "start"]
