import { Event } from '../models/Event.js';
import { HttpError } from '../utils/errors.js';
import { escapeRegex, findByIdOrSlug, pickFields } from '../utils/query.js';

const EVENT_FIELDS = [
  'slug',
  'name',
  'area',
  'date',
  'time',
  'category',
  'description',
  'imageUrl',
  'ticketUrl',
  'source',
  'isDemo',
  'isActive',
];

export async function listEvents(req, res) {
  const filter = {};
  const { query, category, isDemo, includeInactive } = req.query;

  if (includeInactive !== 'true') {
    filter.isActive = true;
  }

  if (category && category !== 'all') {
    filter.category = String(category).trim();
  }

  if (isDemo === 'true' || isDemo === 'false') {
    filter.isDemo = isDemo === 'true';
  }

  if (query && String(query).trim()) {
    const rx = new RegExp(escapeRegex(String(query).trim()), 'i');
    filter.$or = [{ name: rx }, { area: rx }, { description: rx }];
  }

  const events = await Event.find(filter).sort({ date: 1, time: 1 }).lean();
  res.json({ count: events.length, events });
}

export async function getEvent(req, res) {
  const event = await findByIdOrSlug(Event, req.params.id);
  if (!event) {
    throw new HttpError(404, 'Event not found.');
  }
  res.json({ event });
}

export async function createEvent(req, res) {
  const data = pickFields(req.body, EVENT_FIELDS);
  const event = await Event.create(data);
  res.status(201).json({ event });
}

export async function updateEvent(req, res) {
  const existing = await findByIdOrSlug(Event, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Event not found.');
  }

  const updates = pickFields(req.body, EVENT_FIELDS);
  const event = await Event.findByIdAndUpdate(existing._id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  res.json({ event });
}

export async function deleteEvent(req, res) {
  const existing = await findByIdOrSlug(Event, req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Event not found.');
  }

  await Event.findByIdAndDelete(existing._id);
  res.json({ deleted: true, id: existing._id.toString() });
}
