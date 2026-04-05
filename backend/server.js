const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);

// CORS Config
app.use(cors({ origin: '*' }));
app.use(express.json());

// Socket.IO Config
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Database setup (using Memory Server for zero-setup local dev if DB_URI is absent)
async function connectDB() {
  if (process.env.DB_URI) {
    await mongoose.connect(process.env.DB_URI);
    console.log('Connected to specified MongoDB database');
  } else {
    console.log('No DB_URI provided, starting in-memory database...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    console.log('Connected to In-Memory MongoDB:', uri);
  }
}

connectDB();

// Basic Routes Placeholder
app.get('/', (req, res) => res.send('Backend Server is running.'));

// Import Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));

// Socket.IO Logic
require('./socket/index')(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
