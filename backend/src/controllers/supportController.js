import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Booking, Notification, SupportCase } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

export async function listSupportCases(req, res) {
  const filter = req.user.role === 'admin' && req.query.all === 'true' ? {} : { user: req.user._id };
  const cases = await SupportCase.find(filter)
    .populate('booking', 'reference kind status serviceDate amount')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ count: cases.length, cases });
}

export async function createSupportCase(req, res) {
  const topic = String(req.body?.topic ?? '').trim();
  const subject = String(req.body?.subject ?? '').trim();
  const message = String(req.body?.message ?? '').trim();
  const bookingRef = String(req.body?.booking ?? '').trim();

  if (!subject || subject.length > 140) {
    throw new HttpError(400, 'Short description (subject) is required (max 140 characters).');
  }
  if (!message || message.length > 2000) {
    throw new HttpError(400, 'Support message is required (max 2000 characters).');
  }

  let bookingId = null;
  if (bookingRef) {
    const query = mongoose.isValidObjectId(bookingRef)
      ? { _id: bookingRef, user: req.user._id }
      : { reference: bookingRef, user: req.user._id };
    const booking = await Booking.findOne(query).lean();
    if (!booking) {
      throw new HttpError(404, 'Referenced booking was not found under your account.');
    }
    bookingId = booking._id;
  }

  const caseNumber = `CASE-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const supportCase = await SupportCase.create({
    caseNumber,
    user: req.user._id,
    booking: bookingId,
    topic,
    subject,
    message,
  });

  await Notification.create({
    user: req.user._id,
    type: 'support',
    text: `Support case opened: ${caseNumber}`,
  });

  res.status(201).json({ supportCase });
}

export async function updateSupportCaseStatus(req, res) {
  const status = String(req.body?.status ?? '').trim();
  if (!['open', 'in_review', 'resolved'].includes(status)) {
    throw new HttpError(400, 'Status must be "open", "in_review", or "resolved".');
  }

  const query = mongoose.isValidObjectId(req.params.id)
    ? { _id: req.params.id }
    : { caseNumber: req.params.id };
  const supportCase = await SupportCase.findOne(query);
  if (!supportCase) throw new HttpError(404, 'Support case not found.');

  if (supportCase.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new HttpError(403, 'You do not have permission to update this support case.');
  }

  supportCase.status = status;
  await supportCase.save();

  res.json({ supportCase });
}
