FROM mcr.microsoft.com/playwright:v1.40.0-focal

# Set working directory
WORKDIR /app

# Copy everything first
COPY . .

# Install backend dependencies
RUN cd backend && npm install

# Install frontend dependencies and build
RUN cd frontend && npm install && npm run build

# Expose port
EXPOSE 5000

# Set environment variable
ENV NODE_ENV=production

# Start the application
CMD ["npm", "start"]
