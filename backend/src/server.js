import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

async function start() {
  try {
    await connectDB();
    const host = process.env.HOST || '0.0.0.0';
    server = app.listen(env.port, host, () => {
      console.log(`AKWANTU backend listening on http://${host}:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start AKWANTU backend:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down AKWANTU backend...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
