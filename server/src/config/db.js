const mongoose = require('mongoose');
const logger = require('../utils/logger');

let memoryServer = null;

async function startMemoryServer() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri();
  logger.info(`In-memory MongoDB started at ${uri}`);
  return uri;
}

async function connectDB() {
  let uri = process.env.MONGODB_URI;
  const wantMemory = process.env.USE_MEMORY_DB === 'true';

  mongoose.set('strictQuery', true);

  if (wantMemory || !uri) {
    uri = await startMemoryServer();
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    logger.warn(`Primary MongoDB connection failed (${err.message}); falling back to in-memory MongoDB`);
    if (!memoryServer) {
      uri = await startMemoryServer();
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      logger.info(`MongoDB connected (memory fallback): ${mongoose.connection.host}/${mongoose.connection.name}`);
    } else {
      throw err;
    }
  }

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  process.on('SIGINT', async () => {
    try {
      await mongoose.connection.close();
      if (memoryServer) await memoryServer.stop();
    } finally {
      process.exit(0);
    }
  });
}

module.exports = connectDB;
