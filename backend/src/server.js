require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const { connectDB } = require('./config/db');
const { configureCloudinary } = require('./config/cloudinary');
const { ensureAdminUser } = require('./utils/seedAdmin');
const { purgeExpiredDeliveredOrders } = require('./utils/orderCleanup');
const { createApp } = require('./app');

async function startServer() {
  await connectDB();
  console.log('Connected to MongoDB Atlas (TwinnTreasures).');

  const cloudinaryReady = configureCloudinary();
  console.log(
    cloudinaryReady
      ? 'Cloudinary configured.'
      : 'Cloudinary not configured yet (using local /uploads fallback for image uploads).'
  );

  const admin = await ensureAdminUser();
  console.log(`Restricted admin account ready: ${admin.email}`);

  await purgeExpiredDeliveredOrders().catch(() => {});
  setInterval(() => {
    purgeExpiredDeliveredOrders().catch(() => {});
  }, 6 * 60 * 60 * 1000).unref();

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.role === 'admin') {
      socket.join('admin');
    } else if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
    }
  });

  app.set('io', io);

  const port = Number(process.env.PORT || 5000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`Twinn Treasures API listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
