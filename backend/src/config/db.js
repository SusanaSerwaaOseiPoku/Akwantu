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

export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not set in .env');
  }
  if (env.mongodbUri.includes('<db_username>') || env.mongodbUri.includes('<db_password>')) {
    throw new Error('Replace <db_username> and <db_password> placeholders in backend/.env with your MongoDB Atlas credentials.');
  }

  const conn = await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: host=${conn.connection.host}, db=${conn.connection.name}`);
  return conn;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
}
