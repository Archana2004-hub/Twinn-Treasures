const dns = require('dns');
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }

  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri);
  } catch (err) {
    if (
      err &&
      (err.code === 'ECONNREFUSED' ||
        err.syscall === 'querySrv' ||
        String(err.message).includes('querySrv'))
    ) {
      // Fallback to public DNS when mobile hotspot DNS blocks SRV lookups
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri);
    } else {
      throw err;
    }
  }
  return mongoose.connection;
}

module.exports = { connectDB };
