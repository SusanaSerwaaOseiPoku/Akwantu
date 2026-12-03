import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar || '',
    authProvider: user.authProvider,
    role: user.role,
    tripDates: user.tripDates,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function getAuthConfig(_req, res) {
  res.json({
    googleClientId: env.googleClientId || '',
    googleEnabled: Boolean(env.googleClientId),
  });
}

export async function register(req, res) {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const phone = String(req.body?.phone ?? '').trim();

  if (!name) throw new HttpError(400, 'Name is required.');
  if (name.length > 70) throw new HttpError(400, 'Name must be 70 characters or fewer.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'A valid email address is required.');
  if (password.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters long.');
  }

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    authProvider: 'email',
  });

  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
}

export async function checkAccount(req, res) {
  const raw = String(req.body?.identifier ?? req.body?.email ?? '').trim();
  if (!raw) {
    throw new HttpError(400, 'Enter your email address or phone number.');
  }

  const isEmail = EMAIL_RE.test(raw.toLowerCase());
  const user = isEmail
    ? await User.findOne({ email: raw.toLowerCase() }).select('email name authProvider').lean()
    : await User.findOne({ phone: raw }).select('email name authProvider').lean();

  res.json({
    exists: Boolean(user),
    isEmail,
    email: user ? user.email : isEmail ? raw.toLowerCase() : '',
    firstName: user ? String(user.name || '').split(' ')[0] : '',
    authProvider: user ? user.authProvider : null,
  });
}

export async function login(req, res) {
  const identifier = String(req.body?.email ?? req.body?.identifier ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (!identifier || !password) {
    throw new HttpError(400, 'Email or phone and password are required.');
  }

  const query = EMAIL_RE.test(identifier.toLowerCase())
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };

  const user = await User.findOne(query).select('+passwordHash');
  if (!user) {
    throw new HttpError(401, 'Invalid credentials. Please check your details and try again.');
  }

  if (!user.passwordHash) {
    throw new HttpError(400, 'This account uses Google Sign-In. Click Continue with Google to sign in.');
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw new HttpError(401, 'Invalid credentials. Please check your details and try again.');
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
}

async function verifyGooglePayload({ accessToken, credential }) {
  if (!env.googleClientId) {
    throw new HttpError(
      503,
      'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to backend/.env and restart the server.'
    );
  }

  if (credential) {
    const infoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    const info = await infoRes.json().catch(() => ({}));
    if (!infoRes.ok || info.aud !== env.googleClientId) {
      throw new HttpError(401, 'Invalid Google ID token.');
    }
    if (info.email_verified !== 'true' && info.email_verified !== true) {
      throw new HttpError(401, 'Google account email is not verified.');
    }
    return {
      googleId: info.sub,
      email: String(info.email || '').toLowerCase(),
      name: String(info.name || info.given_name || 'AKWANTU Traveller').trim().slice(0, 70),
      avatar: String(info.picture || ''),
    };
  }

  if (accessToken) {
    const tokenRes = await fetch(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
    );
    const tokenInfo = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || tokenInfo.aud !== env.googleClientId) {
      throw new HttpError(401, 'Invalid Google access token.');
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const profile = await userRes.json().catch(() => ({}));
    if (!userRes.ok || !profile.sub || !profile.email) {
      throw new HttpError(401, 'Could not load verified Google profile.');
    }
    if (profile.email_verified !== true) {
      throw new HttpError(401, 'Google account email is not verified.');
    }
    return {
      googleId: profile.sub,
      email: String(profile.email).toLowerCase(),
      name: String(profile.name || profile.given_name || 'AKWANTU Traveller').trim().slice(0, 70),
      avatar: String(profile.picture || ''),
    };
  }

  throw new HttpError(400, 'Google accessToken or credential is required.');
}

export async function googleAuth(req, res) {
  const { accessToken, credential } = req.body || {};
  const g = await verifyGooglePayload({ accessToken, credential });

  let user = await User.findOne({ $or: [{ googleId: g.googleId }, { email: g.email }] });
  let isNew = false;

  if (!user) {
    user = await User.create({
      name: g.name,
      email: g.email,
      googleId: g.googleId,
      avatar: g.avatar,
      authProvider: 'google',
    });
    isNew = true;
  } else {
    let changed = false;
    if (!user.googleId) {
      user.googleId = g.googleId;
      changed = true;
    }
    if (g.avatar && !user.avatar) {
      user.avatar = g.avatar;
      changed = true;
    }
    if (changed) await user.save();
  }

  const token = signToken(user);
  res.status(isNew ? 201 : 200).json({ token, user: sanitizeUser(user), isNew });
}

export async function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export async function updateMe(req, res) {
  const updates = {};

  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 70) {
      throw new HttpError(400, 'Name must be between 1 and 70 characters.');
    }
    updates.name = name;
  }

  if (req.body?.phone !== undefined) {
    updates.phone = String(req.body.phone).trim();
  }

  if (req.body?.tripDates !== undefined) {
    const arrival = String(req.body.tripDates?.arrival ?? '').trim();
    const departure = String(req.body.tripDates?.departure ?? '').trim();

    if (arrival && !DATE_RE.test(arrival)) {
      throw new HttpError(400, 'Arrival date must be in YYYY-MM-DD format.');
    }
    if (departure && !DATE_RE.test(departure)) {
      throw new HttpError(400, 'Departure date must be in YYYY-MM-DD format.');
    }
    if (arrival && departure && departure <= arrival) {
      throw new HttpError(400, 'Departure date must be after arrival date.');
    }

    updates.tripDates = { arrival, departure };
  }

  const updated = await User.findByIdAndUpdate(req.user._id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  res.json({ user: sanitizeUser(updated) });
}
