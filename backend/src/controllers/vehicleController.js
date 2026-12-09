import { Vehicle } from '../models/Vehicle.js';
import { HttpError } from '../utils/errors.js';
import { escapeRegex, findByIdOrSlug, pickFields } from '../utils/query.js';

const VEHICLE_FIELDS = [
  'slug',
  'name',
  'category',
  'marketplaceCategory',
  'purposes',
  'providerSlug',
  'providerId',
  'area',
  'providerName',
  'capacity',
  'passengerLabel',
  'luggageCapacity',
  'transmission',
  'airConditioning',
  'chauffeurAvailable',
  'price',
  'estimatedPrice',
  'pricingModel',
  'currency',
  'model',
  'colour',
  'registration',
  'imageUrl',
  'images',
  'services',
  'serviceCoverage',
  'description',
  'isVerifiedPartner',
  'isPlaceholder',
  'isDemo',
  'available',
];

export async function listVehicles(req, res) {
  const filter = {};
  const {
    passengers,
    service,
    category,
    marketplaceCategory,
    purpose,
    providerSlug,
    location,
    maxPrice,
    verifiedOnly,
    includeUnavailable,
    sort,
  } = req.query;

  if (includeUnavailable !== 'true') {
    filter.available = true;
  }

  if (passengers !== undefined && Number(passengers) > 0) {
    filter.capacity = { $gte: Number(passengers) };
  }

  if (service && service !== 'all') {
    filter.services = String(service).trim();
  }

  if (category && category !== 'all') {
    filter.category = String(category).trim();
  }

  if (marketplaceCategory && marketplaceCategory !== 'all') {
    filter.marketplaceCategory = String(marketplaceCategory).trim();
  }

  if (purpose && purpose !== 'all') {
    filter.purposes = String(purpose).trim();
  }

  if (providerSlug && providerSlug !== 'all') {
    filter.providerSlug = String(providerSlug).trim();
  }

  if (location && String(location).trim()) {
    const rx = new RegExp(escapeRegex(String(location).trim()), 'i');
    filter.$or = [{ area: rx }, { serviceCoverage: rx }, { name: rx }];
  }

  if (maxPrice !== undefined && Number(maxPrice) > 0) {
    filter.price = { $lte: Number(maxPrice) };
  }

  if (verifiedOnly === 'true') {
    filter.isVerifiedPartner = true;
  }

  const sortOrder =
    sort === 'capacity'
      ? { capacity: 1, price: 1 }
      : { price: 1, capacity: 1 };

  const vehicles = await Vehicle.find(filter).sort(sortOrder).lean();
  res.json({ count: vehicles.length, vehicles });
}

export async function getVehicle(req, res) {
  const vehicle = await findByIdOrSlug(Vehicle, req.params.id);
  if (!vehicle) {
    throw new HttpError(404, 'Vehicle not found.');
  }
  res.json({ vehicle });
}

export async function createVehicle(req, res) {
  const data = pickFields(req.body, VEHICLE_FIELDS);
  const vehicle = await Vehicle.create(data);
  res.status(201).json({ vehicle });
}

export async function updateVehicle(req, res) {
  const existing = await findByIdOrSlug(Vehicle, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Vehicle not found.');
  }

  const updates = pickFields(req.body, VEHICLE_FIELDS);
  const vehicle = await Vehicle.findByIdAndUpdate(existing._id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  res.json({ vehicle });
}

export async function deleteVehicle(req, res) {
  const existing = await findByIdOrSlug(Vehicle, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Vehicle not found.');
  }

  await Vehicle.findByIdAndDelete(existing._id);
  res.json({ deleted: true, id: existing._id.toString() });
}
