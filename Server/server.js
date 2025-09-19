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
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes);

// Socket.io connection handling
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins a room (their own user ID)
  socket.on('join', (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;
    
    // Update user online status
    User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    
    // Join user's personal room
    socket.join(userId);
    
    // Notify all users that this user is online
    socket.broadcast.emit('userOnline', userId);
  });

  // Handle private messages
  socket.on('privateMessage', ({ to, message }) => {
    // Save message to database (you'd call your message service here)
    
    // Send to receiver
    io.to(onlineUsers.get(to)).emit('privateMessage', {
      from: socket.userId,
      message,
      timestamp: new Date()
    });
    
    // Send back to sender for immediate UI update
    socket.emit('messageSent', { message, timestamp: new Date() });
  });

  // Handle typing indicator
  socket.on('typing', ({ to, isTyping }) => {
    socket.to(onlineUsers.get(to)).emit('userTyping', {
      userId: socket.userId,
      isTyping
    });
  });

  // Handle user disconnect
  socket.on('disconnect', async () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      
      // Update user offline status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date()
      });
      
      // Notify all users that this user went offline
      socket.broadcast.emit('userOffline', socket.userId);
    }
    console.log('User disconnected:', socket.id);
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});