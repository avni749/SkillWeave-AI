import Notification from '../models/Notification.js';
import { getIo } from '../socket.js';
import { formatDoc } from '../utils/dbHelpers.js';

export const createNotification = async ({ userId, type, title, message, link }) => {
  try {
    const doc = await Notification.create({
      userId,
      type,
      title,
      content: message,
      link: link ?? null,
    });

    const notification = formatDoc(doc);

    const io = getIo();
    if (io) {
      // Securely emit ONLY to the recipient's personal room
      io.to(`user_${userId}`).emit('new_notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    // Don't throw, notifications shouldn't crash the main transaction
    return null;
  }
};
