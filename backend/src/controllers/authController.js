import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_RE = /^[+\d\s().-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizePhone(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || !PHONE_CHARS_RE.test(trimmed)) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';
  return hasPlus ? `+${digits}` : digits;
}

function phoneVariants(normalized) {
  if (!normalized) return [];
  const set = new Set([normalized]);
  if (/^0\d{9}$/.test(normalized)) {
    set.add(`+233${normalized.slice(1)}`);
    set.add(`233${normalized.slice(1)}`);
  } else if (/^\+233\d{9}$/.test(normalized)) {
    set.add(`0${normalized.slice(4)}`);
    set.add(normalized.slice(1));
  } else if (/^233\d{9}$/.test(normalized)) {
    set.add(`+${normalized}`);
    set.add(`0${normalized.slice(3)}`);
  }
  return [...set];
}

function sanitizeUser(user, hasPasswordOverride) {
  const hasPassword =
    typeof hasPasswordOverride === 'boolean'
      ? hasPasswordOverride
      : Boolean(user.passwordHash);
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email || '',
    phone: user.phone || '',
    avatar: user.avatar || '',
    authProvider: user.authProvider,
    hasPassword,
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
  const password = String(req.body?.password ?? '');
  const rawIdentifier = String(req.body?.identifier ?? '').trim();
  let email = String(req.body?.email ?? '').trim().toLowerCase();
  let rawPhone = String(req.body?.phone ?? '').trim();

  if (!email && !rawPhone && rawIdentifier) {
    if (EMAIL_RE.test(rawIdentifier.toLowerCase())) {
      email = rawIdentifier.toLowerCase();
    } else {
      rawPhone = rawIdentifier;
    }
  }

  const phone = rawPhone ? normalizePhone(rawPhone) : '';

  if (!name) throw new HttpError(400, 'Name is required.');
  if (name.length > 70) throw new HttpError(400, 'Name must be 70 characters or fewer.');
  if (email && !EMAIL_RE.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }
  if (rawPhone && !phone) {
    throw new HttpError(400, 'Please enter a valid phone number.');
  }
  if (!email && !phone) {
    throw new HttpError(400, 'A valid email address or phone number is required.');
  }
  if (password.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters long.');
  }

  if (email) {
    const existingEmail = await User.findOne({ email }).lean();
    if (existingEmail) {
      throw new HttpError(409, 'An account with this email already exists.');
    }
  }
  if (phone) {
    const existingPhone = await User.findOne({ phone: { $in: phoneVariants(phone) } }).lean();
    if (existingPhone) {
      throw new HttpError(409, 'An account with this phone number already exists.');
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const userData = {
    name,
    passwordHash,
    authProvider: email ? 'email' : 'phone',
  };
  if (email) userData.email = email;
  if (phone) userData.phone = phone;

  const user = await User.create(userData);

  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user, true) });
}

export async function checkAccount(req, res) {
  const raw = String(req.body?.identifier ?? req.body?.email ?? req.body?.phone ?? '').trim();
  if (!raw) {
    throw new HttpError(400, 'Enter your email address or phone number.');
  }

  const isEmail = EMAIL_RE.test(raw.toLowerCase());
  const normalizedPhone = isEmail ? '' : normalizePhone(raw);

  if (!isEmail && !normalizedPhone) {
    throw new HttpError(400, 'Enter a valid email address or phone number.');
  }

  const user = isEmail
    ? await User.findOne({ email: raw.toLowerCase() })
        .select('+passwordHash email phone name authProvider')
        .lean()
    : await User.findOne({ phone: { $in: phoneVariants(normalizedPhone) } })
        .select('+passwordHash email phone name authProvider')
        .lean();

  res.json({
    exists: Boolean(user),
    isEmail,
    isPhone: !isEmail,
    identifier: isEmail ? raw.toLowerCase() : normalizedPhone,
    email: user?.email || (isEmail ? raw.toLowerCase() : ''),
    phone: user?.phone || (!isEmail ? normalizedPhone : ''),
    firstName: user ? String(user.name || '').split(' ')[0] : '',
    authProvider: user ? user.authProvider : null,
    hasPassword: Boolean(user?.passwordHash),
  });
}

export async function login(req, res) {
  const identifier = String(
    req.body?.identifier ?? req.body?.email ?? req.body?.phone ?? ''
  ).trim();
  const password = String(req.body?.password ?? '');

  if (!identifier || !password) {
    throw new HttpError(400, 'Email or phone and password are required.');
  }

  const isEmail = EMAIL_RE.test(identifier.toLowerCase());
  const normalizedPhone = isEmail ? '' : normalizePhone(identifier);
  if (!isEmail && !normalizedPhone) {
    throw new HttpError(400, 'Enter a valid email address or phone number.');
  }

  const query = isEmail
    ? { email: identifier.toLowerCase() }
    : { phone: { $in: phoneVariants(normalizedPhone) } };

  const user = await User.findOne(query).select('+passwordHash');
  if (!user) {
    throw new HttpError(401, 'Invalid credentials. Please check your details and try again.');
  }

  if (!user.passwordHash) {
    throw new HttpError(
      400,
      'This account was created with Google and does not have a password yet. Sign in with Google, then add a password in your Profile.'
    );
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    throw new HttpError(401, 'Invalid credentials. Please check your details and try again.');
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user, true) });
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

  let user = await User.findOne({ $or: [{ googleId: g.googleId }, { email: g.email }] }).select(
    '+passwordHash'
  );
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
  res.status(isNew ? 201 : 200).json({
    token,
    user: sanitizeUser(user, Boolean(user.passwordHash)),
    isNew,
  });
}

export async function getMe(req, res) {
  const fresh = await User.findById(req.user._id).select('+passwordHash');
  res.json({ user: sanitizeUser(fresh || req.user, Boolean(fresh?.passwordHash)) });
}

export async function setPassword(req, res) {
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? req.body?.password ?? '');

  if (newPassword.length < 8) {
    throw new HttpError(400, 'New password must be at least 8 characters long.');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new HttpError(404, 'Account not found.');
  }

  if (user.passwordHash) {
    if (!currentPassword) {
      throw new HttpError(400, 'Enter your current password to change it.');
    }
    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      throw new HttpError(401, 'Current password is incorrect.');
    }
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({
    user: sanitizeUser(user, true),
    message: 'Password saved. You can now sign in with your password as well.',
  });
}

export async function updateMe(req, res) {
  const setFields = {};
  const unsetFields = {};

  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 70) {
      throw new HttpError(400, 'Name must be between 1 and 70 characters.');
    }
    setFields.name = name;
  }

  if (req.body?.phone !== undefined) {
    const rawPhone = String(req.body.phone).trim();
    if (!rawPhone) {
      if (!req.user.email) {
        throw new HttpError(400, 'Cannot remove phone number without an email on your account.');
      }
      unsetFields.phone = 1;
    } else {
      const normalized = normalizePhone(rawPhone);
      if (!normalized) {
        throw new HttpError(400, 'Please enter a valid phone number.');
      }
      const existingPhone = await User.findOne({
        _id: { $ne: req.user._id },
        phone: { $in: phoneVariants(normalized) },
      }).lean();
      if (existingPhone) {
        throw new HttpError(409, 'This phone number is already used by another account.');
      }
      setFields.phone = normalized;
    }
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

    setFields.tripDates = { arrival, departure };
  }

  const updateDoc = {};
  if (Object.keys(setFields).length) updateDoc.$set = setFields;
  if (Object.keys(unsetFields).length) updateDoc.$unset = unsetFields;

  const updated = Object.keys(updateDoc).length
    ? await User.findByIdAndUpdate(req.user._id, updateDoc, {
        returnDocument: 'after',
        runValidators: true,
      }).select('+passwordHash')
    : await User.findById(req.user._id).select('+passwordHash');

  res.json({ user: sanitizeUser(updated, Boolean(updated?.passwordHash)) });
}
