import prisma from '../config/prisma.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Fetch all independent dashboard stats concurrently
    const [
      activeCollaborations,
      pendingRequests,
      unreadNotifications,
      openTasks,
      unreadMessages
    ] = await Promise.all([
      prisma.collaborationRoomMember.count({ where: { userId } }),
      prisma.collaborationRequest.count({ where: { receiverId: userId, status: 'PENDING' } }),
      prisma.notification.count({ where: { userId, isRead: false } }),
      prisma.task.count({ where: { assigneeId: userId, status: { not: 'COMPLETED' } } }),
      prisma.message.count({ where: { conversation: { OR: [{ user1Id: userId }, { user2Id: userId }] }, senderId: { not: userId }, isRead: false } })
    ]);

    res.json({
      activeCollaborations,
      pendingRequests,
      unreadNotifications,
      openTasks,
      unreadMessages
    });
  } catch (err) {
    next(err);
  }
};
