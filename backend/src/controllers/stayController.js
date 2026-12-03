import { Stay } from '../models/Stay.js';
import { HttpError } from '../utils/errors.js';
import { escapeRegex, findByIdOrSlug, pickFields } from '../utils/query.js';

const STAY_FIELDS = [
  'slug',
  'name',
  'area',
  'type',
  'bedrooms',
  'capacity',
  'distanceKm',
  'pricePerNight',
  'currency',
  'imageUrl',
  'features',
  'description',
  'providerName',
  'isVerifiedPartner',
  'isDemo',
  'available',
];

export async function listStays(req, res) {
  const filter = {};
  const {
    area,
    type,
    guests,
    bedrooms,
    distance,
    minPrice,
    maxPrice,
    verifiedOnly,
    includeUnavailable,
    sort,
  } = req.query;

  if (includeUnavailable !== 'true') {
    filter.available = true;
  }

  if (area && String(area).trim()) {
    filter.area = new RegExp(escapeRegex(String(area).trim()), 'i');
  }

  if (type && type !== 'all') {
    filter.type = String(type).trim();
  }

  if (guests !== undefined && Number(guests) > 0) {
    filter.capacity = { $gte: Number(guests) };
  }

  if (bedrooms !== undefined && Number(bedrooms) > 0) {
    filter.bedrooms = { $gte: Number(bedrooms) };
  }

  if (distance !== undefined && Number(distance) > 0) {
    filter.distanceKm = { $lte: Number(distance) };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerNight = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.pricePerNight.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.pricePerNight.$lte = Number(maxPrice);
    }
  }

  if (verifiedOnly === 'true') {
    filter.isVerifiedPartner = true;
  }

  const sortOrder =
    sort === 'price'
      ? { pricePerNight: 1, distanceKm: 1 }
      : sort === 'price_desc'
      ? { pricePerNight: -1 }
      : { distanceKm: 1, pricePerNight: 1 };

  const stays = await Stay.find(filter).sort(sortOrder).lean();
  res.json({ count: stays.length, stays });
}

export async function getStay(req, res) {
  const stay = await findByIdOrSlug(Stay, req.params.id);
  if (!stay) {
    throw new HttpError(404, 'Stay not found.');
  }
  res.json({ stay });
}

export async function createStay(req, res) {
  const data = pickFields(req.body, STAY_FIELDS);
  const stay = await Stay.create(data);
  res.status(201).json({ stay });
}

export async function updateStay(req, res) {
  const existing = await findByIdOrSlug(Stay, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Stay not found.');
  }

  const updates = pickFields(req.body, STAY_FIELDS);
  const stay = await Stay.findByIdAndUpdate(existing._id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  res.json({ stay });
}

export async function deleteStay(req, res) {
  const existing = await findByIdOrSlug(Stay, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Stay not found.');
  }

  await Stay.findByIdAndDelete(existing._id);
  res.json({ deleted: true, id: existing._id.toString() });
}
