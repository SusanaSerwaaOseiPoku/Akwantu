import { Event, ItineraryItem } from '../models/index.js';
import { HttpError } from '../utils/errors.js';
import { findByIdOrSlug } from '../utils/query.js';
import { DATE_RE, TIME_RE } from '../utils/dates.js';

export async function listItinerary(req, res) {
  const filter = { user: req.user._id };
  if (['draft', 'saved'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const items = await ItineraryItem.find(filter).sort({ date: 1, time: 1 }).lean();
  res.json({ count: items.length, items });
}

export async function addItineraryItem(req, res) {
  const title = String(req.body?.title ?? '').trim();
  const date = String(req.body?.date ?? '').trim();
  const time = String(req.body?.time ?? '').trim();
  const location = String(req.body?.location ?? '').trim();
  const note = String(req.body?.note ?? '').trim();
  const status = req.body?.status === 'draft' ? 'draft' : 'saved';

  if (!title || title.length > 140) {
    throw new HttpError(400, 'Activity title is required (max 140 characters).');
  }
  if (!DATE_RE.test(date)) {
    throw new HttpError(400, 'Date must be in YYYY-MM-DD format.');
  }
  if (!TIME_RE.test(time)) {
    throw new HttpError(400, 'Time must be in HH:mm format.');
  }

  let resolvedEventId = null;
  if (req.body?.eventId) {
    const event = await findByIdOrSlug(Event, req.body.eventId);
    if (!event) throw new HttpError(404, 'Referenced event not found.');
    resolvedEventId = event._id;

    const duplicate = await ItineraryItem.findOne({
      user: req.user._id,
      eventId: resolvedEventId,
    }).lean();
    if (duplicate) {
      throw new HttpError(409, 'This event is already in your itinerary.');
    }
  }

  const item = await ItineraryItem.create({
    user: req.user._id,
    eventId: resolvedEventId,
    title,
    date,
    time,
    location,
    note,
    status,
  });

  res.status(201).json({ item });
}

export async function updateItineraryItem(req, res) {
  const item = await ItineraryItem.findOne({ _id: req.params.id, user: req.user._id });
  if (!item) throw new HttpError(404, 'Itinerary item not found.');

  if (req.body?.title !== undefined) {
    const title = String(req.body.title).trim();
    if (!title || title.length > 140) {
      throw new HttpError(400, 'Title must be 1–140 characters.');
    }
    item.title = title;
  }
  if (req.body?.date !== undefined) {
    const date = String(req.body.date).trim();
    if (!DATE_RE.test(date)) throw new HttpError(400, 'Date must be in YYYY-MM-DD format.');
    item.date = date;
  }
  if (req.body?.time !== undefined) {
    const time = String(req.body.time).trim();
    if (!TIME_RE.test(time)) throw new HttpError(400, 'Time must be in HH:mm format.');
    item.time = time;
  }
  if (req.body?.location !== undefined) item.location = String(req.body.location).trim();
  if (req.body?.note !== undefined) item.note = String(req.body.note).trim();
  if (req.body?.status !== undefined) {
    if (!['draft', 'saved'].includes(req.body.status)) {
      throw new HttpError(400, 'Status must be "draft" or "saved".');
    }
    item.status = req.body.status;
  }

  await item.save();
  res.json({ item });
}

export async function saveAllDrafts(req, res) {
  const result = await ItineraryItem.updateMany(
    { user: req.user._id, status: 'draft' },
    { $set: { status: 'saved' } }
  );
  res.json({ savedCount: result.modifiedCount });
}

export async function deleteItineraryItem(req, res) {
  const deleted = await ItineraryItem.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!deleted) throw new HttpError(404, 'Itinerary item not found.');
  res.json({ deleted: true, id: deleted._id.toString() });
}

export async function clearItinerary(req, res) {
  const result = await ItineraryItem.deleteMany({ user: req.user._id });
  res.json({ cleared: true, deletedCount: result.deletedCount });
}
