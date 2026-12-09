import { connectDB, disconnectDB } from '../config/db.js';
import { Event, Stay, Vehicle, TransportProvider } from '../models/index.js';
import {
  seedEvents,
  seedStays,
  seedVehicles,
  seedTransportProviders,
} from './seedData.js';

async function upsertBySlug(Model, items) {
  const ops = items.map((item) => ({
    updateOne: {
      filter: { slug: item.slug },
      update: { $setOnInsert: item },
      upsert: true,
    },
  }));
  const res = await Model.bulkWrite(ops);
  return { inserted: res.upsertedCount, existing: items.length - res.upsertedCount };
}

async function runSeed() {
  try {
    await connectDB();
    const eventsRes = await upsertBySlug(Event, seedEvents);
    const staysRes = await upsertBySlug(Stay, seedStays);
    const vehiclesRes = await upsertBySlug(Vehicle, seedVehicles);
    const providersRes = await upsertBySlug(
      TransportProvider,
      seedTransportProviders
    );

    console.log('Seed complete:', {
      events: eventsRes,
      stays: staysRes,
      vehicles: vehiclesRes,
      transportProviders: providersRes,
    });
  } finally {
    await disconnectDB();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
