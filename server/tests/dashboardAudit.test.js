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

const mockUserModel = { findById: jest.fn(), find: jest.fn() };
const mockProfileModel = { findOne: jest.fn(), find: jest.fn() };
const mockConversationModel = { find: jest.fn() };
const mockMessageModel = { countDocuments: jest.fn() };
const mockCollaborationRoomModel = {
  findById: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
};
const mockCollaborationRoomMemberModel = { find: jest.fn(), countDocuments: jest.fn() };
const mockCollaborationRequestModel = {
  findById: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
};
const mockProjectCollaborationRequestModel = { countDocuments: jest.fn() };
const mockNotificationModel = { countDocuments: jest.fn(), create: jest.fn() };
const mockTaskModel = {
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  deleteOne: jest.fn(),
  countDocuments: jest.fn(),
};

jest.unstable_mockModule('../src/models/User.js', () => ({ default: mockUserModel }));
jest.unstable_mockModule('../src/models/Profile.js', () => ({ default: mockProfileModel }));
jest.unstable_mockModule('../src/models/Conversation.js', () => ({ default: mockConversationModel }));
jest.unstable_mockModule('../src/models/Message.js', () => ({ default: mockMessageModel }));
jest.unstable_mockModule('../src/models/CollaborationRoom.js', () => ({ default: mockCollaborationRoomModel }));
jest.unstable_mockModule('../src/models/CollaborationRoomMember.js', () => ({
  default: mockCollaborationRoomMemberModel,
}));
jest.unstable_mockModule('../src/models/CollaborationRequest.js', () => ({
  default: mockCollaborationRequestModel,
}));
jest.unstable_mockModule('../src/models/ProjectCollaborationRequest.js', () => ({
  default: mockProjectCollaborationRequestModel,
}));
jest.unstable_mockModule('../src/models/Notification.js', () => ({ default: mockNotificationModel }));
jest.unstable_mockModule('../src/models/Task.js', () => ({ default: mockTaskModel }));

const { default: app } = await import('../src/app.js');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('Dashboard & Workspace Audit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserModel.findById.mockImplementation((id) =>
      makeQuery({ _id: id, name: 'Test User', email: 'test@example.com' })
    );
    mockUserModel.find.mockImplementation(() => makeQuery([{ _id: 'user-1', name: 'Test User' }]));
    mockProfileModel.findOne.mockImplementation(() => makeQuery({ profilePicture: null }));
    mockProfileModel.find.mockImplementation(() => makeQuery([]));
  });

  test('GET /api/dashboard/stats rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
  });

  test('GET /api/dashboard/stats aggregates requests, rooms, tasks, and unread messages', async () => {
    mockConversationModel.find.mockReturnValue(makeQuery([{ _id: 'conv-1' }]));
    mockCollaborationRoomMemberModel.find.mockReturnValue(makeQuery([{ roomId: 'room-1' }]));
    mockCollaborationRoomModel.countDocuments.mockResolvedValue(1);
    mockCollaborationRequestModel.find.mockReturnValue(makeQuery([{ _id: 'req-1' }]));
    mockCollaborationRequestModel.countDocuments.mockResolvedValue(2);
    mockProjectCollaborationRequestModel.countDocuments.mockResolvedValue(3);
    mockNotificationModel.countDocuments.mockResolvedValue(4);
    mockTaskModel.countDocuments.mockResolvedValue(5);
    mockMessageModel.countDocuments.mockResolvedValue(6);

    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${signToken('user-1')}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      activeCollaborations: 2,
      pendingRequests: 5,
      unreadNotifications: 4,
      openTasks: 5,
      unreadMessages: 6,
    });
  });

  test('POST /api/matching/workspace/:workspaceId/tasks validates assignee membership without crashing', async () => {
    mockCollaborationRequestModel.findById.mockReturnValue(
      makeQuery({ _id: 'ws-1', senderId: 'user-1', receiverId: 'user-2', status: 'ACCEPTED' })
    );
    mockTaskModel.create.mockResolvedValue({
      _id: 'task-1',
      workspaceId: 'ws-1',
      title: 'Build API',
      status: 'TODO',
      assigneeId: 'user-2',
      creatorId: 'user-1',
    });
    mockNotificationModel.create.mockResolvedValue({ _id: 'notif-1', userId: 'user-2' });

    const validRes = await request(app)
      .post('/api/matching/workspace/ws-1/tasks')
      .set('Authorization', `Bearer ${signToken('user-1')}`)
      .send({ title: 'Build API', assigneeId: 'user-2' });

    expect(validRes.status).toBe(201);
    expect(validRes.body.data.title).toBe('Build API');

    const badAssigneeRes = await request(app)
      .post('/api/matching/workspace/ws-1/tasks')
      .set('Authorization', `Bearer ${signToken('user-1')}`)
      .send({ title: 'Build API', assigneeId: 'outsider-99' });

    expect(badAssigneeRes.status).toBe(400);
  });

  test('PUT /api/matching/tasks/:taskId authorizes CollaborationRoom members and blocks outsiders', async () => {
    mockTaskModel.findById.mockReturnValue(
      makeQuery({
        _id: 'task-room-1',
        roomId: 'room-1',
        workspaceId: null,
        title: 'Room Task',
        status: 'TODO',
        creatorId: 'user-1',
      })
    );
    mockCollaborationRequestModel.findById.mockReturnValue(makeQuery(null));
    mockCollaborationRoomModel.findById.mockReturnValue(
      makeQuery({ _id: 'room-1', name: 'Project Room', creatorId: 'user-1' })
    );
    mockCollaborationRoomMemberModel.find.mockReturnValue(
      makeQuery([{ roomId: 'room-1', userId: 'user-1' }, { roomId: 'room-1', userId: 'user-2' }])
    );
    mockTaskModel.findByIdAndUpdate.mockReturnValue(
      makeQuery({
        _id: 'task-room-1',
        roomId: 'room-1',
        title: 'Room Task',
        status: 'COMPLETED',
        creatorId: 'user-1',
      })
    );

    const outsiderRes = await request(app)
      .put('/api/matching/tasks/task-room-1')
      .set('Authorization', `Bearer ${signToken('outsider-99')}`)
      .send({ status: 'COMPLETED' });
    expect(outsiderRes.status).toBe(403);

    const memberRes = await request(app)
      .put('/api/matching/tasks/task-room-1')
      .set('Authorization', `Bearer ${signToken('user-2')}`)
      .send({ status: 'COMPLETED' });
    expect(memberRes.status).toBe(200);
    expect(memberRes.body.data.status).toBe('COMPLETED');
  });

  test('GET /api/collaborations returns rooms with hydrated tasks array and counts', async () => {
    mockCollaborationRoomMemberModel.find
      .mockReturnValueOnce(makeQuery([{ roomId: 'room-1' }]))
      .mockReturnValueOnce(makeQuery([{ _id: 'm-1', roomId: 'room-1', userId: 'user-1' }]));
    mockCollaborationRoomModel.find.mockReturnValue(
      makeQuery([{ _id: 'room-1', name: 'Study Planner', creatorId: 'user-1' }])
    );
    mockTaskModel.find.mockReturnValue(
      makeQuery([
        { _id: 't-1', roomId: 'room-1', status: 'COMPLETED' },
        { _id: 't-2', roomId: 'room-1', status: 'TODO' },
      ])
    );

    const res = await request(app)
      .get('/api/collaborations')
      .set('Authorization', `Bearer ${signToken('user-1')}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].tasks).toHaveLength(2);
    expect(res.body[0]._count.tasks).toBe(2);
  });
});
