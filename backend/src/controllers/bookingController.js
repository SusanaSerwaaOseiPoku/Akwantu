import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Booking, Notification, Stay, User, Vehicle } from '../models/index.js';
import { HttpError } from '../utils/errors.js';
import { findByIdOrSlug } from '../utils/query.js';
import {
  DATE_RE,
  TIME_RE,
  DEMO_POLICY,
  accraToday,
  calcNights,
  calcInclusiveDays,
} from '../utils/dates.js';

async function findUserBooking(idOrRef, user) {
  const key = String(idOrRef ?? '').trim();
  if (!key) return null;

  const query = mongoose.isValidObjectId(key) ? { _id: key } : { reference: key };
  const booking = await Booking.findOne(query);
  if (!booking) return null;

  if (booking.user.toString() !== user._id.toString() && user.role !== 'admin') {
    throw new HttpError(403, 'You do not have access to this booking.');
  }
  return booking;
}

export async function createBooking(req, res) {
  const {
    kind,
    listingId,
    paymentMethod,
    policyAccepted,
    idempotencyKey,
    scenario = 'success',
    searchDetails = {},
  } = req.body || {};

  if (!['stay', 'transport'].includes(kind)) {
    throw new HttpError(400, 'Booking kind must be "stay" or "transport".');
  }
  if (!listingId) {
    throw new HttpError(400, 'listingId (MongoDB _id or slug) is required.');
  }
  if (!policyAccepted) {
    throw new HttpError(400, 'Please review and accept the booking policy to continue.');
  }
  if (!['MoMo', 'Card'].includes(paymentMethod)) {
    throw new HttpError(400, 'paymentMethod must be "MoMo" or "Card".');
  }

  // Double-click / retry idempotency check
  if (idempotencyKey) {
    const existing = await Booking.findOne({
      idempotencyKey: String(idempotencyKey).trim(),
      user: req.user._id,
    });
    if (existing) {
      return res.status(200).json({ booking: existing, idempotentReplay: true });
    }
  }

  // Prototype failure scenarios create zero booking records
  if (scenario === 'unavailable') {
    throw new HttpError(409, 'This listing is no longer available. No payment was taken.');
  }
  if (scenario === 'payment-failed') {
    throw new HttpError(402, 'Payment failed. No booking was confirmed and no money was collected.');
  }
  if (scenario === 'network') {
    throw new HttpError(503, 'Connection interrupted before payment. No booking or charge was created.');
  }

  const today = accraToday();
  let listingSnapshot;
  let normalizedSearch;
  let serviceDate;
  let amount;
  let resolvedListingId;

  if (kind === 'stay') {
    const stay = await findByIdOrSlug(Stay, listingId);
    if (!stay) throw new HttpError(404, 'Stay not found.');
    if (!stay.available) throw new HttpError(409, 'This stay is currently unavailable.');

    const location = String(searchDetails.location || stay.area || '').trim();
    const checkin = String(searchDetails.checkin ?? '').trim();
    const checkout = String(searchDetails.checkout ?? '').trim();
    const guests = Number(searchDetails.guests);

    if (!location) throw new HttpError(400, 'Enter a destination location.');
    if (!DATE_RE.test(checkin) || !DATE_RE.test(checkout)) {
      throw new HttpError(400, 'Valid checkin and checkout dates (YYYY-MM-DD) are required.');
    }
    if (checkin < today) {
      throw new HttpError(400, 'Choose a check-in date today or later (Africa/Accra time).');
    }
    const nights = calcNights(checkin, checkout);
    if (nights < 1) {
      throw new HttpError(400, 'Check-out must be after check-in.');
    }
    if (!Number.isInteger(guests) || guests < 1) {
      throw new HttpError(400, 'Add at least one guest.');
    }
    if (guests > stay.capacity) {
      throw new HttpError(400, `This listing accommodates up to ${stay.capacity} guests.`);
    }

    resolvedListingId = stay._id;
    serviceDate = checkin;
    amount = stay.pricePerNight * nights;
    listingSnapshot = {
      name: stay.name,
      providerName: stay.providerName,
      area: stay.area,
      unitPrice: stay.pricePerNight,
      imageUrl: stay.imageUrl,
    };
    normalizedSearch = { location, checkin, checkout, guests, nights };
  } else {
    const vehicle = await findByIdOrSlug(Vehicle, listingId);
    if (!vehicle) throw new HttpError(404, 'Vehicle not found.');
    if (!vehicle.available) throw new HttpError(409, 'This vehicle is currently unavailable.');

    const pickup = String(searchDetails.pickup ?? '').trim();
    const destination = String(searchDetails.destination ?? '').trim();
    const date = String(searchDetails.date ?? '').trim();
    const time = String(searchDetails.time ?? '').trim();
    const service = String(searchDetails.service ?? '').trim();
    const passengers = Number(searchDetails.passengers);
    const end = String(searchDetails.end ?? '').trim();

    if (!pickup || !destination) {
      throw new HttpError(400, 'Enter both pickup and destination.');
    }
    if (pickup.toLowerCase() === destination.toLowerCase()) {
      throw new HttpError(400, 'Pickup and destination must be different.');
    }
    if (!DATE_RE.test(date) || date < today) {
      throw new HttpError(400, 'Choose a valid pickup date today or later (Africa/Accra time).');
    }
    if (!TIME_RE.test(time)) {
      throw new HttpError(400, 'Pickup time (HH:mm) is required.');
    }
    if (!Number.isInteger(passengers) || passengers < 1) {
      throw new HttpError(400, 'Add at least one passenger.');
    }
    if (passengers > vehicle.capacity) {
      throw new HttpError(400, `This vehicle accommodates up to ${vehicle.capacity} passengers.`);
    }
    if (!vehicle.services.includes(service)) {
      throw new HttpError(400, `This vehicle does not support "${service}".`);
    }

    let days = 1;
    if (service === 'Multi-day') {
      if (!DATE_RE.test(end) || end < date) {
        throw new HttpError(400, 'Multi-day end date must be on or after the pickup date.');
      }
      days = calcInclusiveDays(date, end);
    }

    resolvedListingId = vehicle._id;
    serviceDate = date;
    amount = vehicle.price * (service === 'Multi-day' ? days : 1);
    listingSnapshot = {
      name: vehicle.name,
      providerName: vehicle.providerName,
      area: vehicle.area,
      unitPrice: vehicle.price,
      imageUrl: vehicle.imageUrl,
      model: vehicle.model,
      colour: vehicle.colour,
      registration: vehicle.registration,
    };
    normalizedSearch = {
      pickup,
      destination,
      date,
      time,
      end: service === 'Multi-day' ? end : '',
      days,
      passengers,
      service,
    };
  }

  const status =
    scenario === 'provider-pending'
      ? 'Provider confirmation pending'
      : scenario === 'provider-rejected'
      ? 'Refund pending'
      : 'Confirmed';

  const reference = `AKW-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const booking = await Booking.create({
    reference,
    ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).trim() } : {}),
    user: req.user._id,
    kind,
    listingId: resolvedListingId,
    listingSnapshot,
    searchDetails: normalizedSearch,
    serviceDate,
    amount,
    currency: 'GHS',
    paymentMethod,
    paid: true,
    policySnapshot: DEMO_POLICY,
    policyAcceptedAt: new Date(),
    status,
  });

  if (kind === 'stay') {
    await User.findByIdAndUpdate(req.user._id, {
      tripDates: {
        arrival: normalizedSearch.checkin,
        departure: normalizedSearch.checkout,
      },
    });
  }

  await Notification.create({
    user: req.user._id,
    type: status === 'Refund pending' ? 'refund' : 'booking',
    text: `${status === 'Confirmed' ? 'Booking confirmed' : status}: ${listingSnapshot.name} · ${reference}`,
  });

  return res.status(201).json({ booking });
}

export async function listBookings(req, res) {
  const bookings = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  const today = accraToday();

  const upcoming = bookings.filter((b) => b.serviceDate >= today);
  const past = bookings.filter((b) => b.serviceDate < today);

  const netPaid = bookings
    .filter((b) => b.paid && b.status !== 'Refunded')
    .reduce((sum, b) => sum + b.amount, 0);
  const underRefundReview = bookings
    .filter((b) => ['Refund pending', 'Cancellation requested'].includes(b.status))
    .reduce((sum, b) => sum + b.amount, 0);
  const refunded = bookings
    .filter((b) => b.status === 'Refunded')
    .reduce((sum, b) => sum + b.amount, 0);

  res.json({
    count: bookings.length,
    summary: { netPaid, underRefundReview, refunded, currency: 'GHS' },
    upcoming,
    past,
    bookings,
  });
}

export async function getBooking(req, res) {
  const booking = await findUserBooking(req.params.id, req.user);
  if (!booking) throw new HttpError(404, 'Booking not found.');
  res.json({ booking });
}

export async function requestCancellation(req, res) {
  const booking = await findUserBooking(req.params.id, req.user);
  if (!booking) throw new HttpError(404, 'Booking not found.');

  if (booking.status !== 'Confirmed') {
    throw new HttpError(400, `Cannot request cancellation while status is "${booking.status}".`);
  }

  if (booking.serviceDate <= accraToday()) {
    throw new HttpError(
      400,
      'Same-day or past-service cancellation is not permitted. Contact support to discuss this booking.'
    );
  }

  booking.status = 'Cancellation requested';
  await booking.save();

  await Notification.create({
    user: booking.user,
    type: 'refund',
    text: `Cancellation requested for ${booking.reference}`,
  });

  res.json({ booking });
}

export async function requestModification(req, res) {
  const booking = await findUserBooking(req.params.id, req.user);
  if (!booking) throw new HttpError(404, 'Booking not found.');

  if (booking.status !== 'Confirmed') {
    throw new HttpError(400, 'Modification requests are only available for confirmed bookings.');
  }

  const message = String(req.body?.message ?? '').trim();
  if (!message || message.length > 1000) {
    throw new HttpError(400, 'Please describe the requested change (1–1000 characters).');
  }

  booking.modificationRequests.push({ message });
  await booking.save();

  await Notification.create({
    user: booking.user,
    type: 'booking',
    text: `Modification request recorded for ${booking.reference}`,
  });

  res.json({ booking });
}

export async function updateBookingStatus(req, res) {
  const booking = await findUserBooking(req.params.id, req.user);
  if (!booking) throw new HttpError(404, 'Booking not found.');

  const action = String(req.body?.action ?? '').trim();
  const validTransitions = {
    provider_confirm: { from: 'Provider confirmation pending', to: 'Confirmed' },
    provider_reject: { from: 'Provider confirmation pending', to: 'Refund pending' },
    approve_cancellation: { from: 'Cancellation requested', to: 'Refund pending', cancellationApproved: true },
    complete_refund: { from: 'Refund pending', to: 'Refunded' },
  };

  const transition = validTransitions[action];
  if (!transition) {
    throw new HttpError(
      400,
      'Invalid action. Use one of: provider_confirm, provider_reject, approve_cancellation, complete_refund.'
    );
  }

  if (booking.status !== transition.from) {
    throw new HttpError(
      400,
      `Action "${action}" requires status "${transition.from}", but current status is "${booking.status}".`
    );
  }

  booking.status = transition.to;
  if (transition.cancellationApproved) {
    booking.cancellationApproved = true;
  }
  await booking.save();

  await Notification.create({
    user: booking.user,
    type: ['Refund pending', 'Refunded'].includes(booking.status) ? 'refund' : 'booking',
    text: `${booking.status}: ${booking.reference}`,
  });

  res.json({ booking });
}

export async function updateDriverAssignment(req, res) {
  const booking = await findUserBooking(req.params.id, req.user);
  if (!booking) throw new HttpError(404, 'Booking not found.');

  if (booking.kind !== 'transport') {
    throw new HttpError(400, 'Driver assignment is only applicable to transportation bookings.');
  }
  if (booking.status !== 'Confirmed') {
    throw new HttpError(400, 'Driver assignment requires a confirmed transport booking.');
  }

  const assigned = Boolean(req.body?.assigned);
  booking.driverAssignment = assigned
    ? {
        assigned: true,
        driverName: String(req.body?.driverName || 'AKWANTU Driver').trim(),
        vehicleModel: booking.listingSnapshot.model || '',
        vehicleColour: booking.listingSnapshot.colour || '',
        registration: booking.listingSnapshot.registration || '',
      }
    : {
        assigned: false,
        driverName: '',
        vehicleModel: '',
        vehicleColour: '',
        registration: '',
      };

  await booking.save();
  res.json({ booking });
}
