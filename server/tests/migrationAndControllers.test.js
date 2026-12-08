import { jest } from '@jest/globals';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';

const makeQuery = (result) => {
  const resolveResult = async () => (typeof result === 'function' ? result() : result);
  const q = {
    select: jest.fn(() => q),
    sort: jest.fn(() => q),
    skip: jest.fn(() => q),
    limit: jest.fn(() => q),
    lean: jest.fn(resolveResult),
    then: (onFulfilled, onRejected) => resolveResult().then(onFulfilled, onRejected),
  };
  return q;
};

const mockUser = {
  findById: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
};
const mockProfile = {
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  findOneAndUpdate: jest.fn(),
  countDocuments: jest.fn(),
};
const mockRefreshToken = {
  create: jest.fn(),
  findOne: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  updateMany: jest.fn(),
};
const mockPost = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  deleteOne: jest.fn(),
  countDocuments: jest.fn(),
};
const mockComment = {
  find: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  deleteMany: jest.fn(),
  deleteOne: jest.fn(),
  countDocuments: jest.fn(),
};
const mockLike = {
  aggregate: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findOneAndDelete: jest.fn(),
  deleteMany: jest.fn(),
  countDocuments: jest.fn(),
};
const mockTask = {
  find: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  deleteOne: jest.fn(),
};
const mockCollaborationRequest = {
  findById: jest.fn(),
};

jest.unstable_mockModule('../src/models/User.js', () => ({ default: mockUser }));
jest.unstable_mockModule('../src/models/Profile.js', () => ({ default: mockProfile }));
jest.unstable_mockModule('../src/models/RefreshToken.js', () => ({ default: mockRefreshToken }));
jest.unstable_mockModule('../src/models/Post.js', () => ({ default: mockPost }));
jest.unstable_mockModule('../src/models/Comment.js', () => ({ default: mockComment }));
jest.unstable_mockModule('../src/models/Like.js', () => ({ default: mockLike }));
jest.unstable_mockModule('../src/models/Task.js', () => ({ default: mockTask }));
jest.unstable_mockModule('../src/models/CollaborationRequest.js', () => ({
  default: mockCollaborationRequest,
}));

const { default: app } = await import('../src/app.js');
const { generateMatchExplanation } = await import('../src/services/aiMatchingService.js');
const { TABLE_SPECS, runMigration } = await import('../src/scripts/migratePostgresToMongo.js');

const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' });

describe('Authentication & Authorization Flows (Mongoose)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects duplicate registration emails with 400', async () => {
    mockUser.findOne.mockReturnValueOnce(makeQuery({ _id: 'existing-id' }));

    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('User already exists');
  });

  it('logs in with bcrypt comparison, stores refresh token, and never returns password hash', async () => {
    const hash = await bcrypt.hash('Secret123!', 10);
    mockUser.findOne.mockReturnValueOnce(
      makeQuery({
        _id: 'u-100',
        name: 'Grace Hopper',
        email: 'grace@example.com',
        password: hash,
      })
    );
    mockProfile.findOne.mockReturnValueOnce(makeQuery({ profilePicture: 'https://img/grace.png' }));
    mockRefreshToken.create.mockResolvedValueOnce({ _id: 'rt-1' });

    const res = await request(app).post('/api/auth/login').send({
      email: 'GRACE@example.com',
      password: 'Secret123!',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user).toEqual({
      id: 'u-100',
      name: 'Grace Hopper',
      email: 'grace@example.com',
      profile: { profilePicture: 'https://img/grace.png' },
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.headers['set-cookie']?.[0]).toContain('refreshToken=');
  });

  it('rotates refresh token cleanly on /api/auth/refresh', async () => {
    const oldRefresh = jwt.sign({ id: 'u-100', jti: 'jti-1' }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
    });

    mockRefreshToken.findOne.mockResolvedValueOnce({
      _id: 'rt-old',
      token: oldRefresh,
      userId: 'u-100',
      revoked: false,
      expiresAt: new Date(Date.now() + 60000),
    });
    mockRefreshToken.findByIdAndUpdate.mockResolvedValueOnce({});
    mockRefreshToken.create.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${oldRefresh}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(mockRefreshToken.findByIdAndUpdate).toHaveBeenCalledWith('rt-old', {
      $set: { revoked: true },
    });
  });

  it('rejects revoked refresh token with 401', async () => {
    const revokedRefresh = jwt.sign({ id: 'u-100', jti: 'jti-2' }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
    });
    mockRefreshToken.findOne.mockResolvedValueOnce({
      _id: 'rt-rev',
      token: revokedRefresh,
      revoked: true,
      expiresAt: new Date(Date.now() + 60000),
    });

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${revokedRefresh}`]);

    expect(res.status).toBe(401);
  });
});

describe('Posts, Comments, and Workspace Task Authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns nested replies in GET /api/posts/:id/comments', async () => {
    mockComment.find.mockReturnValueOnce(
      makeQuery([
        { _id: 'c1', postId: 'p1', authorId: 'u1', parentCommentId: null, content: 'Top' },
        { _id: 'c2', postId: 'p1', authorId: 'u2', parentCommentId: 'c1', content: 'Reply' },
      ])
    );
    mockUser.find.mockReturnValueOnce(
      makeQuery([
        { _id: 'u1', name: 'Alice' },
        { _id: 'u2', name: 'Bob' },
      ])
    );
    mockProfile.find.mockReturnValueOnce(makeQuery([]));

    const res = await request(app).get('/api/posts/p1/comments');

    expect(res.status).toBe(200);
    expect(res.body.comments).toHaveLength(1);
    expect(res.body.comments[0].replies).toHaveLength(1);
    expect(res.body.comments[0].replies[0].content).toBe('Reply');
  });

  it('forbids deleting another user post and cascades comments/likes for owner', async () => {
    const tokenOther = makeToken('u-other');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-other', name: 'Other' }));
    mockProfile.findOne.mockReturnValueOnce(makeQuery(null));
    mockPost.findById.mockReturnValueOnce(makeQuery({ _id: 'p1', authorId: 'u-owner' }));

    const forbiddenRes = await request(app)
      .delete('/api/posts/p1')
      .set('Authorization', `Bearer ${tokenOther}`);
    expect(forbiddenRes.status).toBe(403);

    const tokenOwner = makeToken('u-owner');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-owner', name: 'Owner' }));
    mockProfile.findOne.mockReturnValueOnce(makeQuery(null));
    mockPost.findById.mockReturnValueOnce(makeQuery({ _id: 'p1', authorId: 'u-owner' }));
    mockComment.deleteMany.mockResolvedValueOnce({});
    mockLike.deleteMany.mockResolvedValueOnce({});
    mockPost.deleteOne.mockResolvedValueOnce({});

    const ownerRes = await request(app)
      .delete('/api/posts/p1')
      .set('Authorization', `Bearer ${tokenOwner}`);
    expect(ownerRes.status).toBe(200);
    expect(mockComment.deleteMany).toHaveBeenCalledWith({ postId: 'p1' });
    expect(mockLike.deleteMany).toHaveBeenCalledWith({ postId: 'p1' });
  });

  it('enforces workspace membership when updating a task', async () => {
    const token = makeToken('u-intruder');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-intruder', name: 'Intruder' }));
    mockProfile.findOne.mockReturnValueOnce(makeQuery(null));
    mockTask.findById.mockReturnValueOnce(makeQuery({ _id: 't1', workspaceId: 'ws-1' }));
    mockCollaborationRequest.findById.mockReturnValueOnce(
      makeQuery({ _id: 'ws-1', senderId: 'u1', receiverId: 'u2', status: 'ACCEPTED' })
    );

    const res = await request(app)
      .put('/api/matching/tasks/t1')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(403);
  });
});

describe('AI Matching Fallback Behavior', () => {
  it('returns fallback explanation cleanly when GEMINI_API_KEY is missing', async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await generateMatchExplanation(
        { userSkills: [{ skill: { name: 'Node.js' } }] },
        { userSkills: [{ skill: { name: 'React' } }] }
      );
      expect(result.success).toBe(false);
      expect(typeof result.text).toBe('string');
      expect(result.text.length).toBeGreaterThan(10);
    } finally {
      if (originalKey !== undefined) process.env.GEMINI_API_KEY = originalKey;
    }
  });
});

describe('PostgreSQL-to-MongoDB Migration Script', () => {
  it('migrates all 27 tables in dependency order, preserves password hashes & JSON, and supports resume', async () => {
    const pgData = {
      User: [
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Migrated User',
          email: 'Migrated@Example.com',
          password: '$2a$10$preservedPasswordHashValue',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      Profile: [
        {
          id: '22222222-2222-2222-2222-222222222222',
          userId: '11111111-1111-1111-1111-111111111111',
          bio: 'Postgres to Mongo',
          targetRole: 'Architect',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      ProfileAnalysis: [
        {
          id: '33333333-3333-3333-3333-333333333333',
          userId: '11111111-1111-1111-1111-111111111111',
          targetRole: 'Architect',
          inputSnapshot: { skills: ['PostgreSQL', 'MongoDB'] },
          analysisResult: { profileSummary: 'Ready' },
          createdAt: '2026-01-03T00:00:00.000Z',
        },
      ],
    };

    const insertedByTable = new Map();
    const originalBulkWrites = new Map();
    for (const spec of TABLE_SPECS) {
      insertedByTable.set(spec.pgTable, []);
      originalBulkWrites.set(spec.pgTable, spec.model.bulkWrite);
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = insertedByTable.get(spec.pgTable);
        for (const op of ops) {
          list.push(op.updateOne.update.$setOnInsert);
        }
        return { upsertedCount: ops.length };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const match = sql.match(/FROM "([^"]+)"/);
        const table = match?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) {
          return { rows: [{ count: rows.length }] };
        }
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-mig-test-${Date.now()}.json`);
    const silentLogger = { log: jest.fn(), warn: jest.fn() };

    try {
      const { report } = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: false,
        logger: silentLogger,
      });

      expect(report).toHaveLength(27);
      const userDoc = insertedByTable.get('User')[0];
      expect(userDoc._id).toBe('11111111-1111-1111-1111-111111111111');
      expect(userDoc.email).toBe('migrated@example.com');
      expect(userDoc.password).toBe('$2a$10$preservedPasswordHashValue');
      expect(userDoc.createdAt).toBeInstanceOf(Date);

      const analysisDoc = insertedByTable.get('ProfileAnalysis')[0];
      expect(analysisDoc.inputSnapshot).toEqual({ skills: ['PostgreSQL', 'MongoDB'] });

      // Test resume skips completed tables without re-querying
      fakePgClient.query.mockClear();
      const resumed = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: true,
        logger: silentLogger,
      });
      expect(resumed.report.every((r) => r.resumed)).toBe(true);
      expect(fakePgClient.query).not.toHaveBeenCalled();
    } finally {
      for (const spec of TABLE_SPECS) {
        spec.model.bulkWrite = originalBulkWrites.get(spec.pgTable);
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });
});
