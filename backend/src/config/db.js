import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDbStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}

export function isDbConfigured() {
  const uri = (process.env.MONGODB_URI || env.mongodbUri || '').trim();
  return Boolean(
    uri && !uri.includes('<db_username>') && !uri.includes('<db_password>')
  );
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const uri = (process.env.MONGODB_URI || env.mongodbUri || '').trim();
  if (!uri) {
    const err = new Error('Database connection is not configured on this server.');
    err.status = 503;
    err.code = 'MISSING_MONGODB_URI';
    err.expose = true;
    throw err;
  }
  if (uri.includes('<db_username>') || uri.includes('<db_password>')) {
    const err = new Error(
      'Database connection uses placeholder credentials. Update MONGODB_URI with your MongoDB Atlas credentials.'
    );
    err.status = 503;
    err.code = 'INVALID_MONGODB_URI';
    err.expose = true;
    throw err;
  }

  if (!globalThis.__akwantuMongoPromise) {
    globalThis.__akwantuMongoPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((conn) => {
        console.log(
          `MongoDB connected: host=${conn.connection.host}, db=${conn.connection.name}`
        );
        return conn;
      })
      .catch((err) => {
        globalThis.__akwantuMongoPromise = null;
        throw err;
      });
  }

  return globalThis.__akwantuMongoPromise;
}

export async function disconnectDB() {
  globalThis.__akwantuMongoPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}
