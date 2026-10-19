import prisma from '../config/prisma.js';
import { getIo } from '../socket.js';

export const createNotification = async ({ userId, type, title, message, link }) => {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        content: message, // Prisma schema uses `content`
        link
      }
    });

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
