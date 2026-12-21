import CollaborationRoom from '../models/CollaborationRoom.js';
import CollaborationRoomMember from '../models/CollaborationRoomMember.js';
import CollaborationRequest from '../models/CollaborationRequest.js';
import ProjectCollaborationRequest from '../models/ProjectCollaborationRequest.js';
import Notification from '../models/Notification.js';
import Task from '../models/Task.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [userConversations, memberships, acceptedRequests] = await Promise.all([
      Conversation.find({
        $or: [{ user1Id: userId }, { user2Id: userId }],
      })
        .select('_id')
        .lean(),
      CollaborationRoomMember.find({ userId }).select('roomId').lean(),
      CollaborationRequest.find({
        status: 'ACCEPTED',
        $or: [{ senderId: userId }, { receiverId: userId }],
      })
        .select('_id')
        .lean(),
    ]);

    const convIds = userConversations.map((c) => String(c._id));
    const roomIds = memberships.map((m) => String(m.roomId));
    const acceptedReqIds = acceptedRequests.map((r) => String(r._id));

    const taskOrConditions = [{ assigneeId: userId }];
    if (acceptedReqIds.length > 0) {
      taskOrConditions.push({ workspaceId: { $in: acceptedReqIds } });
    }
    if (roomIds.length > 0) {
      taskOrConditions.push({ roomId: { $in: roomIds } });
      taskOrConditions.push({ workspaceId: { $in: roomIds } });
    }

    const [
      activeRoomCount,
      pendingMatchingRequests,
      pendingProjectRequests,
      unreadNotifications,
      openTasks,
      unreadMessages,
    ] = await Promise.all([
      roomIds.length > 0
        ? CollaborationRoom.countDocuments({ _id: { $in: roomIds } })
        : Promise.resolve(0),
      CollaborationRequest.countDocuments({ receiverId: userId, status: 'PENDING' }),
      ProjectCollaborationRequest.countDocuments({ ownerId: userId, status: 'pending' }),
      Notification.countDocuments({ userId, isRead: false }),
      Task.countDocuments({
        status: { $ne: 'COMPLETED' },
        $or: taskOrConditions,
      }),
      convIds.length > 0
        ? Message.countDocuments({
            conversationId: { $in: convIds },
            senderId: { $ne: userId },
            isRead: false,
          })
        : Promise.resolve(0),
    ]);

    res.json({
      activeCollaborations: activeRoomCount + acceptedReqIds.length,
      pendingRequests: pendingMatchingRequests + pendingProjectRequests,
      unreadNotifications,
      openTasks,
      unreadMessages,
    });
  } catch (err) {
    next(err);
  }
};
