import mongoose from 'mongoose';
import { env } from './env.js';
import {
  seedEvents,
  seedVehicles,
  seedTransportProviders,
} from '../data/seedData.js';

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

async function ensureSparseUserIndexes(conn) {
  try {
    const col = conn.connection.collection('users');
    const indexes = await col.indexes().catch(() => []);
    const emailIdx = indexes.find((i) => i.name === 'email_1');
    const phoneIdx = indexes.find((i) => i.name === 'phone_1');
    if ((emailIdx && !emailIdx.sparse) || !phoneIdx || !phoneIdx.sparse) {
      await col.updateMany({ phone: '' }, { $unset: { phone: 1 } });
      await col.updateMany({ email: '' }, { $unset: { email: 1 } });
      if (emailIdx && !emailIdx.sparse) await col.dropIndex('email_1').catch(() => {});
      if (phoneIdx && !phoneIdx.sparse) await col.dropIndex('phone_1').catch(() => {});
      await col.createIndex({ email: 1 }, { unique: true, sparse: true });
      await col.createIndex({ phone: 1 }, { unique: true, sparse: true });
      console.log('Migrated users email/phone indexes to unique sparse.');
    }
  } catch (err) {
    console.warn('[AKWANTU index check]', err.message);
  }
}

async function ensureSeedEvents(conn) {
  if (env.nodeEnv === 'test') return;
  try {
    const col = conn.connection.collection('events');
    const now = new Date();
    const ops = seedEvents.map((ev) => ({
      updateOne: {
        filter: { slug: ev.slug },
        update: { $setOnInsert: { ...ev, createdAt: now, updatedAt: now } },
        upsert: true,
      },
    }));
    const res = await col.bulkWrite(ops);
    if (res.upsertedCount > 0) {
      console.log(`Seeded ${res.upsertedCount} new Accra events.`);
    }
  } catch (err) {
    console.warn('[AKWANTU event seed check]', err.message);
  }
}

async function ensureSeedTransport(conn) {
  if (env.nodeEnv === 'test') return;
  try {
    const now = new Date();
    const pCol = conn.connection.collection('transportproviders');
    const pOps = seedTransportProviders.map((p) => ({
      updateOne: {
        filter: { slug: p.slug },
        update: { $setOnInsert: { ...p, createdAt: now, updatedAt: now } },
        upsert: true,
      },
    }));
    const pRes = await pCol.bulkWrite(pOps);

    const vCol = conn.connection.collection('vehicles');
    const vOps = seedVehicles.map((v) => ({
      updateOne: {
        filter: { slug: v.slug },
        update: { $setOnInsert: { ...v, createdAt: now, updatedAt: now } },
        upsert: true,
      },
    }));
    const vRes = await vCol.bulkWrite(vOps);

    if (pRes.upsertedCount > 0 || vRes.upsertedCount > 0) {
      console.log(
        `Seeded ${pRes.upsertedCount} transport providers and ${vRes.upsertedCount} vehicles.`
      );
    }
  } catch (err) {
    console.warn('[AKWANTU transport seed check]', err.message);
  }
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
      .then(async (conn) => {
        console.log(
          `MongoDB connected: host=${conn.connection.host}, db=${conn.connection.name}`
        );
        await ensureSparseUserIndexes(conn);
        await ensureSeedEvents(conn);
        await ensureSeedTransport(conn);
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
