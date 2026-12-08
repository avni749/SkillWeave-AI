import CollaborationRoomMember from '../models/CollaborationRoomMember.js';
import CollaborationRequest from '../models/CollaborationRequest.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const userConversations = await Conversation.find({
      $or: [{ user1Id: userId }, { user2Id: userId }],
    })
      .select('_id')
      .lean();
    const convIds = userConversations.map((c) => String(c._id));

    const [
      activeCollaborations,
      pendingRequests,
      unreadNotifications,
      openTasks,
      unreadMessages,
    ] = await Promise.all([
      CollaborationRoomMember.countDocuments({ userId }),
      CollaborationRequest.countDocuments({ receiverId: userId, status: 'PENDING' }),
      Notification.countDocuments({ userId, isRead: false }),
      Task.countDocuments({ assigneeId: userId, status: { $ne: 'COMPLETED' } }),
      convIds.length > 0
        ? Message.countDocuments({
            conversationId: { $in: convIds },
            senderId: { $ne: userId },
            isRead: false,
          })
        : Promise.resolve(0),
    ]);

    res.json({
      activeCollaborations,
      pendingRequests,
      unreadNotifications,
      openTasks,
      unreadMessages,
    });
  } catch (err) {
    next(err);
  }
};
