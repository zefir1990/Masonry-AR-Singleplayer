FROM node:20-slim

# Install Python3 for build script
RUN apt-get update && apt-get install -y python3 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Run build script
RUN python3 tools/build.py

# Expose port
EXPOSE 8080

# Start server
CMD ["node", "server.js"]
