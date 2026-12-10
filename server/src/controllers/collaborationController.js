import CollaborationRoom from '../models/CollaborationRoom.js';
import CollaborationRoomMember from '../models/CollaborationRoomMember.js';
import TeamMessage from '../models/TeamMessage.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { createNotification } from '../services/notificationService.js';
import { formatDoc, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

const hydrateMembers = async (memberDocs, profileFields = 'userId profilePicture') => {
  const userIds = memberDocs.map((m) => m.userId);
  const usersMap = await loadUsersWithProfilesMap(userIds, {
    userFields: 'name',
    profileFields,
  });

  return memberDocs.map((m) => {
    const member = formatDoc(m);
    member.user = usersMap.get(member.userId) || null;
    return member;
  });
};

const hydrateTasks = async (taskDocs) => {
  const userIds = [];
  for (const t of taskDocs) {
    if (t.assigneeId) userIds.push(t.assigneeId);
    if (t.creatorId) userIds.push(t.creatorId);
  }
  const usersMap = await loadUsersWithProfilesMap(userIds, {
    userFields: 'name',
    profileFields: 'userId profilePicture',
  });

  return taskDocs.map((t) => {
    const task = formatDoc(t);
    task.assignee = task.assigneeId ? usersMap.get(task.assigneeId) || null : null;
    const creator = usersMap.get(task.creatorId);
    task.creator = creator ? { id: creator.id, name: creator.name } : null;
    return task;
  });
};

export const createRoom = async (req, res, next) => {
  try {
    const { name, description, memberIds } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Room name is required' });
    }

    const uniqueMemberIds = [...new Set([req.user.id, ...(Array.isArray(memberIds) ? memberIds : [])].filter(Boolean))];
    const existingUsers = await User.find({ _id: { $in: uniqueMemberIds } })
      .select('_id')
      .lean();
    if (existingUsers.length !== uniqueMemberIds.length) {
      return res.status(400).json({ message: 'One or more member user IDs were not found' });
    }

    const roomDoc = await CollaborationRoom.create({
      name: String(name).trim(),
      description: description ?? null,
      creatorId: req.user.id,
    });
    const room = formatDoc(roomDoc);

    const memberDocs = await CollaborationRoomMember.insertMany(
      uniqueMemberIds.map((uid) => ({ roomId: room.id, userId: uid }))
    );

    room.members = await hydrateMembers(memberDocs);

    const addedOtherIds = uniqueMemberIds.filter((id) => id !== req.user.id);
    if (addedOtherIds.length > 0) {
      await Promise.all(
        addedOtherIds.map((id) =>
          createNotification({
            userId: id,
            type: 'ROOM_ADDED',
            title: 'Added to Collaboration Room',
            message: `You were added to ${room.name}.`,
            link: `/collaborations/${room.id}`,
          })
        )
      );
    }

    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
};

export const getRooms = async (req, res, next) => {
  try {
    const memberships = await CollaborationRoomMember.find({ userId: req.user.id })
      .select('roomId')
      .lean();
    const roomIds = [...new Set(memberships.map((m) => m.roomId))];

    if (roomIds.length === 0) {
      return res.json([]);
    }

    const [roomDocs, allMemberDocs, taskCounts] = await Promise.all([
      CollaborationRoom.find({ _id: { $in: roomIds } }).sort({ updatedAt: -1 }).lean(),
      CollaborationRoomMember.find({ roomId: { $in: roomIds } }).lean(),
      Task.aggregate([
        { $match: { roomId: { $in: roomIds } } },
        { $group: { _id: '$roomId', count: { $sum: 1 } } },
      ]),
    ]);

    const hydratedMembers = await hydrateMembers(allMemberDocs);
    const membersByRoom = new Map();
    for (const m of hydratedMembers) {
      if (!membersByRoom.has(m.roomId)) membersByRoom.set(m.roomId, []);
      membersByRoom.get(m.roomId).push(m);
    }

    const taskCountMap = new Map(taskCounts.map((t) => [String(t._id), t.count]));

    const rooms = roomDocs.map((doc) => {
      const room = formatDoc(doc);
      room.members = membersByRoom.get(room.id) || [];
      room._count = { tasks: taskCountMap.get(room.id) || 0 };
      return room;
    });

    res.json(rooms);
  } catch (error) {
    next(error);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const membership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();

    if (!membership) {
      return res.status(404).json({ message: 'Room not found or you are not a member' });
    }

    const roomDoc = await CollaborationRoom.findById(roomId).lean();
    if (!roomDoc) {
      return res.status(404).json({ message: 'Room not found or you are not a member' });
    }

    const [memberDocs, creatorDoc, taskCount] = await Promise.all([
      CollaborationRoomMember.find({ roomId }).lean(),
      User.findById(roomDoc.creatorId).select('name').lean(),
      Task.countDocuments({ roomId }),
    ]);

    const room = formatDoc(roomDoc);
    room.members = await hydrateMembers(memberDocs, 'userId profilePicture targetRole');
    room.creator = creatorDoc ? { name: creatorDoc.name } : null;
    room._count = { tasks: taskCount };

    res.json(room);
  } catch (error) {
    next(error);
  }
};

export const addMember = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }

    const checkMembership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();

    if (!checkMembership) {
      return res.status(403).json({ message: 'Not authorized to add members' });
    }

    const targetUser = await User.findById(userId).select('_id').lean();
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existing = await CollaborationRoomMember.findOne({ roomId, userId })
      .select('_id')
      .lean();
    if (existing) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    const newMemberDoc = await CollaborationRoomMember.create({ roomId, userId });
    const [hydrated] = await hydrateMembers([newMemberDoc]);
    const room = await CollaborationRoom.findById(roomId).select('name').lean();

    await createNotification({
      userId,
      type: 'ROOM_ADDED',
      title: 'Added to Collaboration Room',
      message: `You were added to ${room?.name || 'a collaboration room'}.`,
      link: `/collaborations/${roomId}`,
    });

    res.status(201).json(hydrated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'User is already a member' });
    }
    next(error);
  }
};

export const getRoomMessages = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const membership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();

    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const messageDocs = await TeamMessage.find({ roomId }).sort({ createdAt: 1 }).lean();
    const senderIds = messageDocs.map((m) => m.senderId);
    const senderMap = await loadUsersWithProfilesMap(senderIds, {
      userFields: 'name',
      profileFields: 'userId profilePicture',
    });

    const messages = messageDocs.map((m) => {
      const msg = formatDoc(m);
      msg.sender = senderMap.get(msg.senderId) || null;
      return msg;
    });

    res.json(messages);
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const membership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();

    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const taskDocs = await Task.find({ roomId }).sort({ createdAt: -1 }).lean();
    const tasks = await hydrateTasks(taskDocs);

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { title, description, assigneeId } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    const membership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();

    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    if (assigneeId) {
      const assigneeMembership = await CollaborationRoomMember.findOne({
        roomId,
        userId: assigneeId,
      })
        .select('_id')
        .lean();
      if (!assigneeMembership) {
        return res.status(400).json({ message: 'Assignee must be a room member' });
      }
    }

    const taskDoc = await Task.create({
      roomId,
      title: String(title).trim(),
      description: description ?? null,
      assigneeId: assigneeId || null,
      creatorId: req.user.id,
    });

    const [task] = await hydrateTasks([taskDoc]);

    if (assigneeId && assigneeId !== req.user.id) {
      await createNotification({
        userId: assigneeId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `You were assigned a task: ${title}`,
        link: `/collaborations/${roomId}`,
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
    const { status } = req.body;

    const membership = await CollaborationRoomMember.findOne({
      roomId,
      userId: req.user.id,
    })
      .select('_id')
      .lean();
    if (!membership) return res.status(403).json({ message: 'Unauthorized' });

    const taskDoc = await Task.findOneAndUpdate(
      { _id: taskId, roomId },
      { $set: { status } },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!taskDoc) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const [task] = await hydrateTasks([taskDoc]);

    if (status === 'COMPLETED') {
      const members = await CollaborationRoomMember.find({ roomId }).select('userId').lean();
      const otherMembers = members.filter((m) => m.userId !== req.user.id);

      if (otherMembers.length > 0) {
        await Promise.all(
          otherMembers.map((m) =>
            createNotification({
              userId: m.userId,
              type: 'TASK_COMPLETED',
              title: 'Task Completed',
              message: `${req.user.name} completed task: ${task.title}`,
              link: `/collaborations/${roomId}`,
            })
          )
        );
      }
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};
