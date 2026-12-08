import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

const makeQuery = (result) => {
  const q = {
    select: jest.fn(() => q),
    sort: jest.fn(() => q),
    skip: jest.fn(() => q),
    limit: jest.fn(() => q),
    lean: jest.fn(async () => (typeof result === 'function' ? result() : result)),
  };
  return q;
};

const mockUserModel = {
  findById: jest.fn(),
  find: jest.fn(),
};

const mockProfileModel = {
  findOne: jest.fn(),
  find: jest.fn(),
};

const mockConversationModel = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findByIdAndUpdate: jest.fn(),
};

const mockMessageModel = {
  aggregate: jest.fn(),
  countDocuments: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  updateMany: jest.fn(),
};

jest.unstable_mockModule('../src/models/User.js', () => ({ default: mockUserModel }));
jest.unstable_mockModule('../src/models/Profile.js', () => ({ default: mockProfileModel }));
jest.unstable_mockModule('../src/models/Conversation.js', () => ({ default: mockConversationModel }));
jest.unstable_mockModule('../src/models/Message.js', () => ({ default: mockMessageModel }));

const { default: app } = await import('../src/app.js');
const { initSocket } = await import('../src/socket.js');
const http = await import('http');

const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' });

describe('Chat API & Authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects unauthenticated requests to /api/chat/conversations', async () => {
    const res = await request(app).get('/api/chat/conversations');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns conversations with otherUser and unreadCount for authenticated user', async () => {
    const token = makeToken('user-1');

    mockUserModel.findById.mockReturnValueOnce(
      makeQuery({ _id: 'user-1', name: 'Alice', email: 'alice@example.com' })
    );
    mockProfileModel.findOne.mockReturnValueOnce(makeQuery(null));

    mockConversationModel.find.mockReturnValueOnce(
      makeQuery([
        {
          _id: 'conv-1',
          user1Id: 'user-1',
          user2Id: 'user-2',
          updatedAt: new Date().toISOString(),
        },
        {
          _id: 'conv-orphan',
          user1Id: 'user-1',
          user2Id: 'deleted-user',
          updatedAt: new Date().toISOString(),
        },
      ])
    );

    mockUserModel.find.mockReturnValueOnce(
      makeQuery([{ _id: 'user-2', name: 'Bob' }])
    );
    mockProfileModel.find.mockReturnValueOnce(
      makeQuery([{ _id: 'prof-2', userId: 'user-2', profilePicture: null }])
    );

    mockMessageModel.aggregate
      .mockResolvedValueOnce([
        {
          _id: 'conv-1',
          doc: { _id: 'msg-1', content: 'Hi Alice', senderId: 'user-2', isRead: false },
        },
      ])
      .mockResolvedValueOnce([{ _id: 'conv-1', count: 1 }]);

    const res = await request(app)
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.conversations).toHaveLength(1);
    expect(res.body.conversations[0]).toMatchObject({
      id: 'conv-1',
      otherUser: { id: 'user-2', name: 'Bob' },
      unreadCount: 1,
    });
  });

  it('forbids non-members from reading messages of a conversation', async () => {
    const token = makeToken('user-3');
    mockUserModel.findById.mockReturnValueOnce(
      makeQuery({ _id: 'user-3', name: 'Eve', email: 'eve@example.com' })
    );
    mockProfileModel.findOne.mockReturnValueOnce(makeQuery(null));
    mockConversationModel.findOne.mockReturnValueOnce(makeQuery(null));

    const res = await request(app)
      .get('/api/chat/messages/conv-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('returns messages in chronological order for an authorized member', async () => {
    const token = makeToken('user-1');
    mockUserModel.findById.mockReturnValueOnce(
      makeQuery({ _id: 'user-1', name: 'Alice', email: 'alice@example.com' })
    );
    mockProfileModel.findOne.mockReturnValueOnce(makeQuery(null));
    mockConversationModel.findOne.mockReturnValueOnce(
      makeQuery({ _id: 'conv-1', user1Id: 'user-1', user2Id: 'user-2' })
    );
    mockMessageModel.find.mockReturnValueOnce(
      makeQuery([
        { _id: 'msg-1', conversationId: 'conv-1', senderId: 'user-2', content: 'Hello!', isRead: false },
      ])
    );
    mockUserModel.find.mockReturnValueOnce(makeQuery([{ _id: 'user-2', name: 'Bob' }]));
    mockProfileModel.find.mockReturnValueOnce(makeQuery([]));

    const res = await request(app)
      .get('/api/chat/messages/conv-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.messages).toHaveLength(1);
    expect(res.body.messages[0].content).toBe('Hello!');
  });

  it('creates or returns a conversation via /api/chat/conversations/:userId', async () => {
    const token = makeToken('user-1');
    mockUserModel.findById.mockReturnValueOnce(
      makeQuery({ _id: 'user-1', name: 'Alice', email: 'alice@example.com' })
    );
    mockProfileModel.findOne.mockReturnValueOnce(makeQuery(null));

    mockUserModel.find.mockReturnValueOnce(makeQuery([{ _id: 'user-2', name: 'Bob' }]));
    mockProfileModel.find.mockReturnValueOnce(makeQuery([]));

    mockConversationModel.findOne.mockReturnValueOnce(makeQuery(null));
    mockConversationModel.create.mockResolvedValueOnce({
      _id: 'conv-new',
      user1Id: 'user-1',
      user2Id: 'user-2',
      updatedAt: new Date().toISOString(),
    });
    mockMessageModel.findOne.mockReturnValueOnce(makeQuery(null));
    mockMessageModel.countDocuments.mockResolvedValueOnce(0);

    const res = await request(app)
      .get('/api/chat/conversations/user-2')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.conversationId).toBe('conv-new');
    expect(res.body.conversation.otherUser.id).toBe('user-2');
  });
});

describe('Socket.IO Initialization', () => {
  it('initializes Socket.IO server without errors', () => {
    const server = http.createServer(app);
    expect(() => initSocket(server)).not.toThrow();
    server.close();
  });
});
