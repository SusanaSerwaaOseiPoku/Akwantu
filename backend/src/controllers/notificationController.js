import { Notification } from '../models/Notification.js';
import { HttpError } from '../utils/errors.js';

export async function listNotifications(req, res) {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .lean();
  const unreadCount = notifications.filter((n) => !n.read).length;

  res.json({ count: notifications.length, unreadCount, notifications });
}

export async function markNotificationRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } },
    { returnDocument: 'after' }
  );

  if (!notification) {
    throw new HttpError(404, 'Notification not found.');
  }

  res.json({ notification });
}

export async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true } }
  );

  res.json({ markedRead: result.modifiedCount });
}
