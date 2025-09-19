import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    let newSocket = null;
    
    if (user) {
      console.log('SocketContext: Connecting to socket with user:', user);
      newSocket = io(import.meta.env.VITE_SOCKET_URL);
      
      newSocket.emit('join', user._id);
      
      newSocket.on('userOnline', (userId) => {
        setOnlineUsers(prev => [...prev, userId]);
      });
      
      newSocket.on('userOffline', (userId) => {
        setOnlineUsers(prev => prev.filter(id => id !== userId));
      });

      setSocket(newSocket);
    }

    return () => {
      if (newSocket) {
        newSocket.disconnect();
      }
    };
  }, [user]);

  const sendPrivateMessage = (to, message) => {
    if (socket) {
      socket.emit('privateMessage', { to, message });
    }
  };

  const sendTyping = (to, isTyping) => {
    if (socket) {
      socket.emit('typing', { to, isTyping });
    }
  };

  const value = {
    socket,
    onlineUsers,
    sendPrivateMessage,
    sendTyping
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};