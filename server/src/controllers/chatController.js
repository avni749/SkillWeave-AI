import prisma from '../config/prisma.js';

export const getConversations = async (req, res) => {
  const userId = req.user.id;
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }]
      },
      include: {
        user1: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        user2: { select: { id: true, name: true, profile: { select: { profilePicture: true } } } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    const formatted = conversations.map(c => {
      const otherUser = c.user1Id === userId ? c.user2 : c.user1;
      // Get count of unread messages for this user in this conversation
      // We'll calculate it via a separate query for accuracy, but doing it in JS if small isn't ideal.
      // Alternatively, we can let the frontend fetch unread count or rely on a simple query.
      return {
        id: c.id,
        otherUser,
        lastMessage: c.messages[0] || null,
        updatedAt: c.updatedAt
      };
    });

    // Manually attach unread counts
    for (let conv of formatted) {
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: conv.id,
          senderId: conv.otherUser.id,
          isRead: false
        }
      });
      conv.unreadCount = unreadCount;
    }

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
    let conversation = await prisma.conversation.findFirst({
      where: {
        OR: [
          { user1Id: userId, user2Id: otherUserId },
          { user1Id: otherUserId, user2Id: userId }
        ]
      }
    });

    if (!conversation) {
      const [u1, u2] = userId < otherUserId ? [userId, otherUserId] : [otherUserId, userId];
      conversation = await prisma.conversation.create({
        data: { user1Id: u1, user2Id: u2 }
      });
    }

    res.json({ success: true, conversationId: conversation.id });
  } catch (err) {
    console.error('getOrCreateConversation Error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMessages = async (req, res) => {
  const userId = req.user.id;
  const { conversationId } = req.params;

  try {
    const conv = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ user1Id: userId }, { user2Id: userId }]
      }
    });
    
    if (!conv) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: {
          select: { id: true, name: true, profile: { select: { profilePicture: true } } }
        }
      }
    });

    res.json({ success: true, messages });
  } catch (err) {
    console.error('getMessages Error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
