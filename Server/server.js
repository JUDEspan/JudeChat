const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/message');
const User = require('./models/user');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["https://jude-chat.vercel.app", "http://localhost:5173"], // Added Vercel URL
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors({
  origin: ["https://jude-chat.vercel.app", "http://localhost:5173"], // Proper CORS config
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Added for form data
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ===== FIXED ROUTES - NO /api PREFIX =====
app.use('/auth', authRoutes);        // Now: /auth/login, /auth/register
app.use('/users', userRoutes);       // Now: /users/profile, etc.
app.use('/messages', messageRoutes); // Now: /messages/send, etc.

// Health check route (for testing)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'success', 
    message: 'JudeChat API is running!',
    timestamp: new Date().toISOString()
  });
});

// Socket.io connection handling (unchanged)
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;
    
    User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    socket.join(userId);
    socket.broadcast.emit('userOnline', userId);
  });

  socket.on('privateMessage', ({ to, message }) => {
    io.to(onlineUsers.get(to)).emit('privateMessage', {
      from: socket.userId,
      message,
      timestamp: new Date()
    });
    socket.emit('messageSent', { message, timestamp: new Date() });
  });

  socket.on('typing', ({ to, isTyping }) => {
    socket.to(onlineUsers.get(to)).emit('userTyping', {
      userId: socket.userId,
      isTyping
    });
  });

  socket.on('disconnect', async () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date()
      });
      socket.broadcast.emit('userOffline', socket.userId);
    }
    console.log('User disconnected:', socket.id);
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI) // Added fallback
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});