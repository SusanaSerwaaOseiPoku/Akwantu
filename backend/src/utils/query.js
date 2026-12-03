import mongoose from 'mongoose';

export function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findByIdOrSlug(Model, idOrSlug) {
  const key = String(idOrSlug ?? '').trim();
  if (!key) return null;

  if (mongoose.isValidObjectId(key)) {
    const byId = await Model.findById(key);
    if (byId) return byId;
  }

  return Model.findOne({ slug: key });
}

export function pickFields(source, allowedKeys) {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of allowedKeys) {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}
