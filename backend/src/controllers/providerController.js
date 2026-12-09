import { TransportProvider } from '../models/TransportProvider.js';
import { Vehicle } from '../models/Vehicle.js';
import { HttpError } from '../utils/errors.js';
import { escapeRegex, findByIdOrSlug, pickFields } from '../utils/query.js';

const PROVIDER_FIELDS = [
  'slug',
  'name',
  'logo',
  'coverImage',
  'description',
  'contactNumber',
  'whatsappNumber',
  'website',
  'location',
  'serviceAreas',
  'categories',
  'services',
  'airportPickup',
  'priceHint',
  'isPlaceholder',
  'isActive',
];

export async function listTransportProviders(req, res) {
  const { query, category, purpose, location, passengers, includeInactive } =
    req.query;
  const filter = {};
  if (includeInactive !== 'true') {
    filter.isActive = true;
  }
  if (category && category !== 'all') {
    filter.categories = String(category).trim();
  }
  if (purpose && purpose !== 'all') {
    filter.services = String(purpose).trim();
  }
  if (location && String(location).trim()) {
    const rx = new RegExp(escapeRegex(String(location).trim()), 'i');
    filter.$or = [{ location: rx }, { serviceAreas: rx }, { name: rx }];
  }
  if (query && String(query).trim()) {
    const rx = new RegExp(escapeRegex(String(query).trim()), 'i');
    filter.$or = [
      { name: rx },
      { description: rx },
      { location: rx },
      { serviceAreas: rx },
      { categories: rx },
      { services: rx },
    ];
  }

  const [providers, allVehicles] = await Promise.all([
    TransportProvider.find(filter).sort({ createdAt: 1, name: 1 }).lean(),
    Vehicle.find({ available: true }).sort({ price: 1, capacity: 1 }).lean(),
  ]);

  const minPassengers =
    passengers !== undefined && Number(passengers) > 0 ? Number(passengers) : 0;

  const enriched = providers
    .map((p) => {
      const fleet = allVehicles.filter(
        (v) =>
          (v.providerSlug && v.providerSlug === p.slug) ||
          (v.providerId && String(v.providerId) === String(p._id)) ||
          v.providerName === p.name
      );
      return { ...p, vehicles: fleet };
    })
    .filter(
      (p) =>
        !minPassengers || p.vehicles.some((v) => Number(v.capacity) >= minPassengers)
    );

  res.json({ count: enriched.length, providers: enriched });
}

export async function getTransportProvider(req, res) {
  const provider = await findByIdOrSlug(TransportProvider, req.params.id);
  if (!provider) {
    throw new HttpError(404, 'Transportation provider not found.');
  }

  const vehicles = await Vehicle.find({
    available: true,
    $or: [
      { providerSlug: provider.slug },
      { providerId: provider._id },
      { providerName: provider.name },
    ],
  })
    .sort({ price: 1, capacity: 1 })
    .lean();

  res.json({ provider: { ...provider.toObject(), vehicles } });
}

export async function createTransportProvider(req, res) {
  const data = pickFields(req.body, PROVIDER_FIELDS);
  const provider = await TransportProvider.create(data);
  res.status(201).json({ provider });
}

export async function updateTransportProvider(req, res) {
  const existing = await findByIdOrSlug(TransportProvider, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Transportation provider not found.');
  }
  const updates = pickFields(req.body, PROVIDER_FIELDS);
  const provider = await TransportProvider.findByIdAndUpdate(
    existing._id,
    updates,
    { returnDocument: 'after', runValidators: true }
  );
  res.json({ provider });
}

export async function deleteTransportProvider(req, res) {
  const existing = await findByIdOrSlug(TransportProvider, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Transportation provider not found.');
  }
  await TransportProvider.findByIdAndDelete(existing._id);
  res.json({ deleted: true, id: existing._id.toString() });
}
