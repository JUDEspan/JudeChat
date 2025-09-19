#!/bin/bash

echo "Starting JudeChat Development Environment..."

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   sudo systemctl start mongod"
    echo "   or"
    echo "   mongod --dbpath /path/to/your/db"
    echo ""
fi

# Start the server
echo "🚀 Starting server..."
cd Server
npm install
npm run dev &
SERVER_PID=$!

# Wait a moment for server to start
sleep 3

# Start the client
echo "🌐 Starting client..."
cd ../Client
npm install
npm run dev &
CLIENT_PID=$!

echo ""
echo "✅ Development environment started!"
echo "📱 Client: http://localhost:5173"
echo "🔧 Server: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user to stop
wait $SERVER_PID $CLIENT_PID
