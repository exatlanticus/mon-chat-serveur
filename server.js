// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// In-memory messages (simple demo). Use a DB in production.
let messages = [];
let onlineUsers = {};

io.on('connection', (socket) => {
  console.log('Client connected', socket.id);

  socket.on('join', (name) => {
    socket.data.name = name;
    onlineUsers[socket.id] = { name, id: socket.id };
    socket.emit('init', messages);
    io.emit('presence', Object.values(onlineUsers));
  });

  socket.on('message:new', (msg) => {
    const message = { id: Date.now() + '-' + Math.random(), ...msg };
    messages.push(message);
    io.emit('message:new', message);
  });

  socket.on('message:update', ({ id, text }) => {
    messages = messages.map(m => m.id === id ? { ...m, text, edited: true } : m);
    io.emit('message:update', { id, text });
  });

  socket.on('message:delete', (id) => {
    messages = messages.filter(m => m.id !== id);
    io.emit('message:delete', id);
  });

  socket.on('typing', (isTyping) => {
    socket.broadcast.emit('typing', { name: socket.data.name || 'Anonyme', isTyping });
  });

  socket.on('disconnect', () => {
    delete onlineUsers[socket.id];
    io.emit('presence', Object.values(onlineUsers));
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log('Server running on', PORT));
