import prisma from '../config/prisma.js';
import { createNotification } from '../services/notificationService.js';

export const createRoom = async (req, res, next) => {
  try {
    const { name, description, memberIds } = req.body;
    
    // Create the room with the creator as a member
    const room = await prisma.collaborationRoom.create({
      data: {
        name,
        description,
        creatorId: req.user.id,
        members: {
          create: [
            { userId: req.user.id },
            ...(memberIds || []).map(id => ({ userId: id }))
          ]
        }
      },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, name: true, profile: { select: { profilePicture: true } } }
            }
          }
        }
      }
    });

    // Create notifications for added members (except creator)
    if (memberIds && memberIds.length > 0) {
      await Promise.all(memberIds.map(id => createNotification({
        userId: id,
        type: 'ROOM_ADDED',
        title: 'Added to Collaboration Room',
        message: `You were added to ${room.name}.`,
        link: `/collaborations/${room.id}`
      })));
    }

    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

export const getRooms = async (req, res, next) => {
  try {
    const rooms = await prisma.collaborationRoom.findMany({
      where: {
        members: {
          some: { userId: req.user.id }
        }
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } }
          }
        },
        _count: {
          select: { tasks: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(rooms);
  } catch (error) {
    next(error);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const room = await prisma.collaborationRoom.findFirst({
      where: {
        id: roomId,
        members: {
          some: { userId: req.user.id }
        }
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, profile: { select: { profilePicture: true, targetRole: true } } } }
          }
        },
        creator: { select: { name: true } },
        _count: {
          select: { tasks: true }
        }
      }
    });

    if (!room) {
      return res.status(404).json({ message: 'Room not found or you are not a member' });
    }

    res.json(room);
  } catch (error) {
    next(error);
  }
};

export const addMember = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;
    
    // Check if the current user is in the room
    const checkMembership = await prisma.collaborationRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId: req.user.id } }
    });
    
    if (!checkMembership) {
      return res.status(403).json({ message: 'Not authorized to add members' });
    }

    const newMember = await prisma.collaborationRoomMember.create({
      data: {
        roomId,
        userId
      },
      include: {
        user: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } }
      }
    });

    const room = await prisma.collaborationRoom.findUnique({ where: { id: roomId } });

    await createNotification({
      userId,
      type: 'ROOM_ADDED',
      title: 'Added to Collaboration Room',
      message: `You were added to ${room.name}.`,
      link: `/collaborations/${roomId}`
    });

    res.status(201).json(newMember);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'User is already a member' });
    }
    next(error);
  }
};

export const getRoomMessages = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    
    // Verify membership
    const membership = await prisma.collaborationRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId: req.user.id } }
    });
    
    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const messages = await prisma.teamMessage.findMany({
      where: { roomId },
      include: {
        sender: {
          select: { id: true, name: true, profile: { select: { profilePicture: true } } }
        }
      },
      orderBy: { createdAt: 'asc' }
    });
    
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    
    const membership = await prisma.collaborationRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId: req.user.id } }
    });
    
    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const tasks = await prisma.task.findMany({
      where: { roomId },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { title, description, assigneeId } = req.body;
    
    const membership = await prisma.collaborationRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId: req.user.id } }
    });
    
    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const task = await prisma.task.create({
      data: {
        roomId,
        title,
        description,
        assigneeId,
        creatorId: req.user.id
      },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { name: true } }
      }
    });

    if (assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `You were assigned a task: ${title}`,
        link: `/collaborations/${roomId}`
      });
    }

    res.status(201).json(task);
  } catch (error) {
    next(error);
  }
};

export const updateTaskStatus = async (req, res, next) => {
  try {
    const { roomId, taskId } = req.params;
    const { status } = req.body; // TODO, IN_PROGRESS, COMPLETED

    const membership = await prisma.collaborationRoomMember.findUnique({
      where: { roomId_userId: { roomId, userId: req.user.id } }
    });
    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const task = await prisma.task.update({
      where: { id: taskId, roomId },
      data: { status },
      include: {
        assignee: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        creator: { select: { name: true } }
      }
    });

    if (status === 'COMPLETED') {
      const room = await prisma.collaborationRoom.findUnique({
        where: { id: roomId },
        include: { members: true }
      });
      // Notify other members
      const notifications = room.members
        .filter(m => m.userId !== req.user.id)
        .map(m => ({
          userId: m.userId,
          type: 'TASK_COMPLETED',
          title: 'Task Completed',
          message: `${req.user.name} completed task: ${task.title}`,
          link: `/collaborations/${roomId}`
        }));
        
      if (notifications.length > 0) {
        await Promise.all(notifications.map(n => createNotification({
          userId: n.userId,
          type: n.type,
          title: n.title,
          message: n.message,
          link: n.link
        })));
      }
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};
