import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { formatDoc, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

export const getConversations = async (req, res) => {
  const userId = req.user.id;
  try {
    const conversations = await Conversation.find({
      $or: [{ user1Id: userId }, { user2Id: userId }],
    })
      .sort({ updatedAt: -1 })
      .lean();

    const otherUserIds = conversations.map((c) =>
      c.user1Id === userId ? c.user2Id : c.user1Id
    );
    const convIds = conversations.map((c) => String(c._id));

    const [usersMap, lastMessagesAgg, unreadAgg] = await Promise.all([
      loadUsersWithProfilesMap(otherUserIds, {
        userFields: 'name',
        profileFields: 'userId profilePicture',
      }),
      convIds.length > 0
        ? Message.aggregate([
            { $match: { conversationId: { $in: convIds } } },
            { $sort: { createdAt: -1 } },
            { $group: { _id: '$conversationId', doc: { $first: '$$ROOT' } } },
          ])
        : Promise.resolve([]),
      convIds.length > 0
        ? Message.aggregate([
            {
              $match: {
                conversationId: { $in: convIds },
                senderId: { $ne: userId },
                isRead: false,
              },
            },
            { $group: { _id: '$conversationId', count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
    ]);

    const lastMsgMap = new Map(
      lastMessagesAgg.map((item) => [String(item._id), formatDoc(item.doc)])
    );
    const unreadMap = new Map(
      unreadAgg.map((item) => [String(item._id), item.count])
    );

    const formatted = conversations
      .map((c) => {
        const convId = String(c._id);
        const otherId = c.user1Id === userId ? c.user2Id : c.user1Id;
        const otherUser = usersMap.get(otherId) || null;
        if (!otherUser) return null;
        return {
          id: convId,
          otherUser,
          lastMessage: lastMsgMap.get(convId) || null,
          unreadCount: unreadMap.get(convId) || 0,
          updatedAt: c.updatedAt,
        };
      })
      .filter(Boolean);

    res.json({ success: true, conversations: formatted });
  } catch (err) {
    console.error('getConversations Error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getOrCreateConversation = async (req, res) => {
  const userId = req.user.id;
  const otherUserId = req.params.userId;

  if (userId === otherUserId) {
    return res.status(400).json({ success: false, message: 'Cannot chat with yourself' });
  }

  try {
    const usersMap = await loadUsersWithProfilesMap([otherUserId], {
      userFields: 'name',
      profileFields: 'userId profilePicture',
    });
    const otherUser = usersMap.get(otherUserId);

    if (!otherUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let conversation = await Conversation.findOne({
      $or: [
        { user1Id: userId, user2Id: otherUserId },
        { user1Id: otherUserId, user2Id: userId },
      ],
    }).lean();

    if (!conversation) {
      const [u1, u2] = userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];
      try {
        const created = await Conversation.create({ user1Id: u1, user2Id: u2 });
        conversation = formatDoc(created);
      } catch (err) {
        if (err.code === 11000) {
          conversation = await Conversation.findOne({ user1Id: u1, user2Id: u2 }).lean();
        } else {
          throw err;
        }
      }
    }

    const convObj = formatDoc(conversation);
    const [lastMessageDoc, unreadCount] = await Promise.all([
      Message.findOne({ conversationId: convObj.id }).sort({ createdAt: -1 }).lean(),
      Message.countDocuments({
        conversationId: convObj.id,
        senderId: { $ne: userId },
        isRead: false,
      }),
    ]);

    res.json({
      success: true,
      conversationId: convObj.id,
      conversation: {
        id: convObj.id,
        otherUser,
        lastMessage: lastMessageDoc ? formatDoc(lastMessageDoc) : null,
        unreadCount,
        updatedAt: convObj.updatedAt,
      },
    });
  } catch (err) {
    console.error('getOrCreateConversation Error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMessages = async (req, res) => {
  const userId = req.user.id;
  const { conversationId } = req.params;

  try {
    const conv = await Conversation.findOne({
      _id: conversationId,
      $or: [{ user1Id: userId }, { user2Id: userId }],
    })
      .select('_id')
      .lean();

    if (!conv) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const messageDocs = await Message.find({ conversationId })
      .sort({ createdAt: 1 })
      .lean();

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

    res.json({ success: true, messages });
  } catch (err) {
    console.error('getMessages Error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
