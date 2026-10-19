import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from './config/prisma.js';

let io;
// Use a Map of userId -> Set of socketIds to handle multiple tabs
const onlineUsers = new Map();

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: decoded.id };
      next();
    } catch (err) {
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
        const conv = await prisma.conversation.findFirst({
          where: {
            id: conversationId,
            OR: [{ user1Id: userId }, { user2Id: userId }]
          }
        });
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
        const workspace = await prisma.collaborationRequest.findUnique({
          where: { id: workspaceId }
        });
        if (workspace && (workspace.senderId === userId || workspace.receiverId === userId)) {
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
      const { conversationId, content } = data;
      
      try {
        const conv = await prisma.conversation.findFirst({
          where: {
            id: conversationId,
            OR: [{ user1Id: userId }, { user2Id: userId }]
          }
        });
        
        if (!conv) return;

        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: userId,
            content,
          },
          include: { 
            sender: { 
              select: { 
                id: true, 
                name: true, 
                profile: { select: { profilePicture: true } } 
              } 
            } 
          }
        });

        io.to(conversationId).emit('receive_message', message);
        
        // Also emit to the specific users globally so they see notifications if not in the room
        const otherUserId = conv.user1Id === userId ? conv.user2Id : conv.user1Id;
        const otherUserSockets = onlineUsers.get(otherUserId);
        if (otherUserSockets) {
          otherUserSockets.forEach(sockId => {
            io.to(sockId).emit('new_message_notification', message);
          });
        }
      } catch (err) {
        console.error('Socket send_message error:', err);
      }
    });

    socket.on('mark_read', async (conversationId) => {
      try {
        const conv = await prisma.conversation.findFirst({
          where: {
            id: conversationId,
            OR: [{ user1Id: userId }, { user2Id: userId }]
          }
        });
        if (!conv) return;

        await prisma.message.updateMany({
          where: {
            conversationId,
            senderId: { not: userId },
            isRead: false
          },
          data: { isRead: true }
        });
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
        const membership = await prisma.collaborationRoomMember.findUnique({
          where: { roomId_userId: { roomId, userId } }
        });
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
      const { roomId, content } = data;
      try {
        const membership = await prisma.collaborationRoomMember.findUnique({
          where: { roomId_userId: { roomId, userId } }
        });
        if (!membership) return;

        const message = await prisma.teamMessage.create({
          data: { roomId, senderId: userId, content },
          include: {
            sender: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } }
          }
        });

        io.to(`team_${roomId}`).emit('receive_team_message', message);
        
        // Notify other room members
        const roomMembers = await prisma.collaborationRoomMember.findMany({ where: { roomId } });
        const { createNotification } = await import('./services/notificationService.js');
        for (const m of roomMembers) {
          if (m.userId !== userId) {
            await createNotification({
              userId: m.userId,
              type: 'TEAM_MESSAGE',
              title: 'New Team Message',
              message: `New message in your team room.`,
              link: `/collaborations/${roomId}`
            });
          }
        }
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
      // data: { workspaceId, ... }
      try {
        const workspace = await prisma.collaborationRequest.findUnique({
          where: { id: data.workspaceId }
        });
        if (workspace && (workspace.senderId === userId || workspace.receiverId === userId)) {
          socket.to(`workspace_${data.workspaceId}`).emit('workspace_task_updated', data);
        }
      } catch (err) {
        console.error('Socket workspace_task_updated error:', err);
      }
    });

    socket.on('check_online', (userIds) => {
      const statuses = {};
      userIds.forEach(id => {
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
