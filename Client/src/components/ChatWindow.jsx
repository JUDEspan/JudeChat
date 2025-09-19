import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  Divider,
  Avatar,
  Chip
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';

const ChatWindow = ({ selectedChat, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const { sendPrivateMessage, sendTyping } = useSocket();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages();
      
      // Listen for new messages
      const handlePrivateMessage = ({ from, message, timestamp }) => {
        if (from === selectedChat._id || selectedChat._id === from) {
          setMessages(prev => [...prev, {
            sender: from,
            content: message,
            timestamp,
            isOwn: from === currentUser._id
          }]);
        }
      };

      // Listen for typing
      const handleUserTyping = ({ userId, isTyping: typing }) => {
        if (userId === selectedChat._id) {
          setIsTyping(typing);
        }
      };

      // Add event listeners (this would be in socket context in a real app)
      // socket.on('privateMessage', handlePrivateMessage);
      // socket.on('userTyping', handleUserTyping);

      return () => {
        // socket.off('privateMessage', handlePrivateMessage);
        // socket.off('userTyping', handleUserTyping);
      };
    }
  }, [selectedChat]);

  const fetchMessages = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/messages/${selectedChat._id}`
      );
      setMessages(res.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    try {
      // Send via API
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/messages`, {
        receiverId: selectedChat._id,
        content: newMessage.trim()
      });

      // Send via socket
      sendPrivateMessage(selectedChat._id, newMessage.trim());

      setMessages(prev => [...prev, {
        ...res.data,
        isOwn: true
      }]);

      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = (e) => {
    const typing = e.target.value.length > 0;
    sendTyping(selectedChat._id, typing);
    setNewMessage(e.target.value);
  };

  if (!selectedChat) {
    return (
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="h6">Select a chat to start messaging</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Chat Header */}
      <Paper elevation={1} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Avatar sx={{ mr: 2 }} src={selectedChat.avatar}>
            {selectedChat.username.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="h6">{selectedChat.username}</Typography>
            <Typography variant="caption" color="text.secondary">
              {selectedChat.isOnline ? 'Online' : `Last seen ${new Date(selectedChat.lastSeen).toLocaleTimeString()}`}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Messages */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {messages.map((message, index) => (
          <Box
            key={index}
            sx={{
              mb: 2,
              display: 'flex',
              justifyContent: message.isOwn ? 'flex-end' : 'flex-start'
            }}
          >
            <Paper
              sx={{
                maxWidth: '70%',
                p: 1.5,
                borderRadius: 2,
                backgroundColor: message.isOwn ? '#1976d2' : '#f5f5f5',
                color: message.isOwn ? 'white' : 'black'
              }}
            >
              <Typography variant="body2">{message.content}</Typography>
              <Typography variant="caption" sx={{ opacity: 0.7, mt: 0.5, display: 'block' }}>
                {new Date(message.createdAt).toLocaleTimeString()}
              </Typography>
            </Paper>
          </Box>
        ))}
        
        {isTyping && (
          <Box sx={{ mb: 2, pl: 2 }}>
            <Typography variant="caption" color="text.secondary">
              {selectedChat.username} is typing...
            </Typography>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      {/* Message Input */}
      <Paper elevation={1} sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: 8 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type a message..."
            value={newMessage}
            onChange={handleTyping}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(e)}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
          />
          <IconButton
            type="submit"
            color="primary"
            disabled={!newMessage.trim()}
            sx={{ borderRadius: 3 }}
          >
            <SendIcon />
          </IconButton>
        </form>
      </Paper>
    </Box>
  );
};

export default ChatWindow;