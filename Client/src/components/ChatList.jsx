import React, { useState, useEffect } from 'react';
import { Box, List, ListItem, ListItemAvatar, ListItemText, Avatar, Typography } from '@mui/material';
import axios from 'axios';

const ChatList = ({ onSelectChat, selectedChat }) => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/users`);
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Box sx={{ width: 300, borderRight: 1, borderColor: 'divider' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h6">Chats</Typography>
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '8px',
            marginTop: '8px',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </Box>
      
      <List sx={{ height: 'calc(100vh - 120px)', overflow: 'auto' }}>
        {filteredUsers.map((user) => (
          <ListItem
            key={user._id}
            selected={selectedChat === user._id}
            onClick={() => onSelectChat(user)}
            sx={{ 
              cursor: 'pointer',
              '&:hover': { backgroundColor: '#f5f5f5' },
              backgroundColor: selectedChat === user._id ? '#e3f2fd' : 'transparent'
            }}
          >
            <ListItemAvatar>
              <Avatar src={user.avatar} alt={user.username}>
                {user.username.charAt(0).toUpperCase()}
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              primary={user.username}
              secondary={
                <React.Fragment>
                  <Typography
                    component="span"
                    variant="body2"
                    color="text.primary"
                  >
                    Last message...
                  </Typography>
                </React.Fragment>
              }
            />
            {user.isOnline && (
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: 'success.main',
                  ml: 'auto'
                }}
              />
            )}
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

export default ChatList;