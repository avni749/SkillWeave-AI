import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Conversation from './models/Conversation.js';
import Message from './models/Message.js';
import CollaborationRequest from './models/CollaborationRequest.js';
import CollaborationRoomMember from './models/CollaborationRoomMember.js';
import TeamMessage from './models/TeamMessage.js';
import { socketCorsOptions } from './config/cors.js';
import { createNotification } from './services/notificationService.js';
import { formatDoc, loadUsersWithProfilesMap } from './utils/dbHelpers.js';

let io;
// Use a Map of userId -> Set of socketIds to handle multiple tabs
const onlineUsers = new Map();

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: socketCorsOptions,
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id').lean();
      if (!user) {
        return next(new Error('Authentication error'));
      }
      socket.user = { id: String(user._id) };
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Join personal room for direct and secure server-to-client notifications
    socket.join(`user_${userId}`);

    // Broadcast online status to everyone
    io.emit('user_online', userId);

    socket.on('join_conversation', async (conversationId) => {
      try {
        const conv = await Conversation.findOne({
          _id: conversationId,
          $or: [{ user1Id: userId }, { user2Id: userId }],
        })
          .select('_id')
          .lean();
        if (conv) {
          socket.join(conversationId);
        }
      } catch (err) {
        console.error('Socket join_conversation error:', err);
      }
    });

    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on('join_workspace', async (workspaceId) => {
      try {
        const workspace = await CollaborationRequest.findById(workspaceId)
          .select('senderId receiverId status')
          .lean();
        if (
          workspace &&
          workspace.status === 'ACCEPTED' &&
          (workspace.senderId === userId || workspace.receiverId === userId)
        ) {
          socket.join(`workspace_${workspaceId}`);
        }
      } catch (err) {
        console.error('Socket join_workspace error:', err);
      }
    });

    socket.on('leave_workspace', (workspaceId) => {
      socket.leave(`workspace_${workspaceId}`);
    });

    socket.on('send_message', async (data) => {
      const conversationId = data?.conversationId;
      const content = typeof data?.content === 'string' ? data.content.trim() : '';
      if (!conversationId || !content) return;

      try {
        const conv = await Conversation.findOne({
          _id: conversationId,
          $or: [{ user1Id: userId }, { user2Id: userId }],
        }).lean();

        if (!conv) return;

        const [messageDoc, senderMap] = await Promise.all([
          Message.create({
            conversationId,
            senderId: userId,
            content,
          }),
          loadUsersWithProfilesMap([userId], {
            userFields: 'name',
            profileFields: 'userId profilePicture',
          }),
        ]);

        await Conversation.findByIdAndUpdate(conversationId, {
          $set: { updatedAt: new Date() },
        });

        const message = formatDoc(messageDoc);
        message.sender = senderMap.get(userId) || null;

        io.to(conversationId).emit('receive_message', message);

        const otherUserId = conv.user1Id === userId ? conv.user2Id : conv.user1Id;
        const otherUserSockets = onlineUsers.get(otherUserId);
        if (otherUserSockets) {
          otherUserSockets.forEach((sockId) => {
            io.to(sockId).emit('new_message_notification', message);
          });
        }
      } catch (err) {
        console.error('Socket send_message error:', err);
      }
    });

    socket.on('mark_read', async (payload) => {
      const conversationId = typeof payload === 'string' ? payload : payload?.conversationId;
      if (!conversationId) return;

      try {
        const conv = await Conversation.findOne({
          _id: conversationId,
          $or: [{ user1Id: userId }, { user2Id: userId }],
        })
          .select('_id')
          .lean();
        if (!conv) return;

        await Message.updateMany(
          {
            conversationId,
            senderId: { $ne: userId },
            isRead: false,
          },
          { $set: { isRead: true } }
        );
        io.to(conversationId).emit('messages_read', { conversationId, readBy: userId });
      } catch (err) {
        console.error('Socket mark_read error:', err);
      }
    });

    socket.on('typing', (conversationId) => {
      if (socket.rooms.has(conversationId)) {
        socket.to(conversationId).emit('typing', { conversationId, userId });
      }
    });

    socket.on('stop_typing', (conversationId) => {
      if (socket.rooms.has(conversationId)) {
        socket.to(conversationId).emit('stop_typing', { conversationId, userId });
      }
    });

    // Team Collaboration Room logic
    socket.on('join_team_room', async (roomId) => {
      try {
        const membership = await CollaborationRoomMember.findOne({ roomId, userId })
          .select('_id')
          .lean();
        if (membership) {
          socket.join(`team_${roomId}`);
        }
      } catch (err) {
        console.error('Socket join_team_room error:', err);
      }
    });

    socket.on('leave_team_room', (roomId) => {
      socket.leave(`team_${roomId}`);
    });

    socket.on('send_team_message', async (data) => {
      const { roomId, content } = data || {};
      if (!roomId || typeof content !== 'string' || !content.trim()) return;

      try {
        const membership = await CollaborationRoomMember.findOne({ roomId, userId })
          .select('_id')
          .lean();
        if (!membership) return;

        const [messageDoc, senderMap, roomMembers] = await Promise.all([
          TeamMessage.create({ roomId, senderId: userId, content }),
          loadUsersWithProfilesMap([userId], {
            userFields: 'name',
            profileFields: 'userId profilePicture',
          }),
          CollaborationRoomMember.find({ roomId }).select('userId').lean(),
        ]);

        const message = formatDoc(messageDoc);
        message.sender = senderMap.get(userId) || null;

        io.to(`team_${roomId}`).emit('receive_team_message', message);

        await Promise.all(
          roomMembers
            .filter((m) => m.userId !== userId)
            .map((m) =>
              createNotification({
                userId: m.userId,
                type: 'TEAM_MESSAGE',
                title: 'New Team Message',
                message: 'New message in your team room.',
                link: `/collaborations/${roomId}`,
              })
            )
        );
      } catch (err) {
        console.error('Socket send_team_message error:', err);
      }
    });

    socket.on('team_typing', (roomId) => {
      if (socket.rooms.has(`team_${roomId}`)) {
        socket.to(`team_${roomId}`).emit('team_typing', { roomId, userId });
      }
    });

    socket.on('team_stop_typing', (roomId) => {
      if (socket.rooms.has(`team_${roomId}`)) {
        socket.to(`team_${roomId}`).emit('team_stop_typing', { roomId, userId });
      }
    });

    socket.on('workspace_task_updated', async (data) => {
      try {
        if (!data?.workspaceId) return;
        const workspace = await CollaborationRequest.findById(data.workspaceId)
          .select('senderId receiverId status')
          .lean();
        if (
          workspace &&
          workspace.status === 'ACCEPTED' &&
          (workspace.senderId === userId || workspace.receiverId === userId)
        ) {
          socket.to(`workspace_${data.workspaceId}`).emit('workspace_task_updated', data);
        }
      } catch (err) {
        console.error('Socket workspace_task_updated error:', err);
      }
    });

    socket.on('check_online', (userIds) => {
      if (!Array.isArray(userIds)) return;
      const statuses = {};
      userIds.forEach((id) => {
        statuses[id] = onlineUsers.has(id) && onlineUsers.get(id).size > 0;
      });
      socket.emit('online_statuses', statuses);
    });

    socket.on('disconnect', () => {
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          io.emit('user_offline', userId);
        }
      }
    });
  });
};

export const getIo = () => io;
