import { Event, Favourite, Stay, Vehicle } from '../models/index.js';
import { HttpError } from '../utils/errors.js';
import { findByIdOrSlug } from '../utils/query.js';

const KIND_TO_MODEL = {
  event: Event,
  stay: Stay,
  transport: Vehicle,
};

export async function listFavourites(req, res) {
  const favs = await Favourite.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();

  const hydrated = await Promise.all(
    favs.map(async (f) => {
      const Model = KIND_TO_MODEL[f.kind];
      const item = Model ? await Model.findById(f.itemId).lean() : null;
      return {
        id: f._id.toString(),
        kind: f.kind,
        itemId: f.itemId.toString(),
        createdAt: f.createdAt,
        item,
      };
    })
  );

  res.json({ count: hydrated.length, favourites: hydrated });
}

export async function addFavourite(req, res) {
  const kind = String(req.body?.kind ?? '').trim();
  const Model = KIND_TO_MODEL[kind];
  if (!Model) {
    throw new HttpError(400, 'kind must be "event", "stay", or "transport".');
  }

  const listing = await findByIdOrSlug(Model, req.body?.itemId);
  if (!listing) {
    throw new HttpError(404, `Listing not found for kind "${kind}".`);
  }

  const favourite = await Favourite.findOneAndUpdate(
    { user: req.user._id, kind, itemId: listing._id },
    { $setOnInsert: { user: req.user._id, kind, itemId: listing._id } },
    { upsert: true, returnDocument: 'after' }
  );

  res.status(201).json({ favourite, item: listing });
}

export async function removeFavourite(req, res) {
  const { kind, itemId } = req.params;
  const Model = KIND_TO_MODEL[kind];
  if (!Model) {
    throw new HttpError(400, 'kind must be "event", "stay", or "transport".');
  }

  const listing = await findByIdOrSlug(Model, itemId);
  const targetId = listing ? listing._id : itemId;

  const deleted = await Favourite.findOneAndDelete({
    user: req.user._id,
    kind,
    itemId: targetId,
  });

  if (!deleted) {
    throw new HttpError(404, 'Saved item not found.');
  }

  res.json({ deleted: true, kind, itemId: targetId.toString() });
}
