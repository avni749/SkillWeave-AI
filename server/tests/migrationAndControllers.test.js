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
  exists: jest.fn(),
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
  aggregate: jest.fn(),
  create: jest.fn(),
  deleteMany: jest.fn(),
  deleteOne: jest.fn(),
  countDocuments: jest.fn(),
};
const mockLike = {
  aggregate: jest.fn(),
  find: jest.fn(),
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
  findOne: jest.fn(),
  create: jest.fn(),
};
const mockCollaborationPreference = {
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
};
const mockTopic = {
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
};
const mockUserTopic = {
  deleteMany: jest.fn(),
  insertMany: jest.fn(),
};
const mockDomain = {
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
};
const mockUserDomain = {
  deleteMany: jest.fn(),
  insertMany: jest.fn(),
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
  buildCollaborationPairKey: (a, b) => [String(a), String(b)].sort().join(':'),
}));
jest.unstable_mockModule('../src/models/CollaborationPreference.js', () => ({
  default: mockCollaborationPreference,
}));
jest.unstable_mockModule('../src/models/Topic.js', () => ({ default: mockTopic }));
jest.unstable_mockModule('../src/models/UserTopic.js', () => ({ default: mockUserTopic }));
jest.unstable_mockModule('../src/models/Domain.js', () => ({ default: mockDomain }));
jest.unstable_mockModule('../src/models/UserDomain.js', () => ({ default: mockUserDomain }));

const { default: app } = await import('../src/app.js');
const { buildTestMongoUri } = await import('../src/config/db.js');
const { generateMatchExplanation } = await import('../src/services/aiMatchingService.js');
const { TABLE_SPECS, runMigration } = await import('../src/scripts/migratePostgresToMongo.js');
const { verifyMigration, getAuthoritativePostgresCounts } = await import('../src/scripts/verifyMigration.js');
const { backfillCollaborationPairKeys } = await import('../src/scripts/backfillCollaborationPairKey.js');
const { inspectMigrationConflicts } = await import('../src/scripts/inspectMigrationConflicts.js');
const {
  normalizeAndValidateUserEmailMap,
  normalizeAndValidateUserIdMap,
  parseMigrationCliArgs,
  resolveExplicitTargetMongoUri,
} = await import('../src/scripts/migrationSafety.js');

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
    mockUser.exists.mockResolvedValueOnce({ _id: 'u-100' });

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

  it('rejects revoked refresh token with 401 and revokes active tokens for reuse detection', async () => {
    const revokedRefresh = jwt.sign({ id: 'u-100', jti: 'jti-2' }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: '7d',
    });
    mockRefreshToken.findOne.mockResolvedValueOnce({
      _id: 'rt-rev',
      token: revokedRefresh,
      userId: 'u-100',
      revoked: true,
      expiresAt: new Date(Date.now() + 60000),
    });
    mockRefreshToken.updateMany.mockResolvedValueOnce({});

    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${revokedRefresh}`]);

    expect(res.status).toBe(401);
    expect(mockRefreshToken.updateMany).toHaveBeenCalledWith(
      { userId: 'u-100', revoked: false },
      { $set: { revoked: true } }
    );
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
    mockPost.findById.mockReturnValueOnce(makeQuery({ _id: 'p1', authorId: 'u-owner' }));

    const forbiddenRes = await request(app)
      .delete('/api/posts/p1')
      .set('Authorization', `Bearer ${tokenOther}`);
    expect(forbiddenRes.status).toBe(403);

    const tokenOwner = makeToken('u-owner');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-owner', name: 'Owner' }));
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

  it('populates isLiked on GET /api/posts/:id when authenticated via optionalProtect', async () => {
    const token = makeToken('u-reader');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-reader', name: 'Reader' }));
    mockPost.findById.mockReturnValueOnce(makeQuery({ _id: 'p1', authorId: 'u-author', content: 'Hi' }));
    mockUser.find.mockReturnValueOnce(makeQuery([{ _id: 'u-author', name: 'Author' }]));
    mockProfile.find.mockReturnValueOnce(makeQuery([]));
    mockLike.countDocuments.mockResolvedValueOnce(1);
    mockComment.countDocuments.mockResolvedValueOnce(0);
    mockLike.findOne.mockReturnValueOnce(makeQuery({ _id: 'like-1' }));

    const res = await request(app)
      .get('/api/posts/p1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.isLiked).toBe(true);
  });

  it('preserves omitted matching preference fields during partial updates (e.g. EditProfile topics/domains save)', async () => {
    const token = makeToken('u1');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u1', name: 'Alice' }));
    mockTopic.find.mockReturnValueOnce(makeQuery([{ _id: 't1', name: 'AI' }]));
    mockUserTopic.deleteMany.mockResolvedValueOnce({});
    mockUserTopic.insertMany.mockResolvedValueOnce([]);
    mockCollaborationPreference.findOneAndUpdate.mockReturnValueOnce(
      makeQuery({
        _id: 'pref-1',
        userId: 'u1',
        lookingForSkills: ['React'],
        preferredTechs: ['MongoDB'],
      })
    );

    const res = await request(app)
      .put('/api/matching/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ topics: ['AI'] });

    expect(res.status).toBe(200);
    expect(mockUserDomain.deleteMany).not.toHaveBeenCalled();
    const updateArg = mockCollaborationPreference.findOneAndUpdate.mock.calls[0][1];
    expect(updateArg.$set).not.toHaveProperty('lookingForSkills');
    expect(updateArg.$set).not.toHaveProperty('preferredTechs');
    expect(updateArg.$set).not.toHaveProperty('projectInterests');
  });

  it('handles bidirectional CollaborationRequest E11000 race with canonical pairKey', async () => {
    const token = makeToken('u1');
    mockUser.findById
      .mockReturnValueOnce(makeQuery({ _id: 'u1', name: 'Alice' }))
      .mockReturnValueOnce(makeQuery({ _id: 'u2' }));
    mockCollaborationRequest.findOne
      .mockReturnValueOnce(makeQuery(null))
      .mockReturnValueOnce(makeQuery({ senderId: 'u2' }));
    const dupErr = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    mockCollaborationRequest.create.mockRejectedValueOnce(dupErr);

    mockCollaborationRequest.find = jest.fn();
    mockCollaborationRequest.bulkWrite = jest.fn();
    mockCollaborationRequest.createIndexes = jest.fn();
    const res = await request(app)
      .post('/api/matching/requests/u2')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('User already requested you');
  });

  it('backfills missing CollaborationRequest.pairKey idempotently and skips duplicates safely', async () => {
    mockCollaborationRequest.find = jest.fn(() =>
      makeQuery([
        { _id: 'r1', senderId: 'u-b', receiverId: 'u-a', status: 'PENDING' },
        { _id: 'r2', senderId: 'u-c', receiverId: 'u-d', pairKey: 'u-c:u-d', status: 'ACCEPTED' },
      ])
    );
    mockCollaborationRequest.bulkWrite = jest.fn(async () => ({ modifiedCount: 1 }));
    mockCollaborationRequest.createIndexes = jest.fn(async () => {});

    const summary = await backfillCollaborationPairKeys({
      dryRun: false,
      logger: { log: jest.fn() },
    });

    expect(summary.totalScanned).toBe(2);
    expect(summary.needingBackfill).toBe(1);
    expect(summary.updatedCount).toBe(1);
    expect(summary.duplicatePairsCount).toBe(0);
    expect(summary.indexEnsured).toBe(true);
    expect(mockCollaborationRequest.bulkWrite).toHaveBeenCalledWith(
      [
        {
          updateOne: {
            filter: { _id: 'r1' },
            update: { $set: { pairKey: 'u-a:u-b' } },
          },
        },
      ],
      { ordered: false }
    );
  });

  it('enforces explicit --target-db, rehearsal target, and production write confirmation', () => {
    const baseUri = 'mongodb+srv://user:pass@cluster.mongodb.net/skillweave?retryWrites=true';

    expect(() => resolveExplicitTargetMongoUri({ targetDb: null, baseUri })).toThrow(
      /Missing required --target-db/
    );
    expect(() =>
      resolveExplicitTargetMongoUri({ targetDb: 'skillweave', baseUri, dryRun: false, confirmProduction: false })
    ).toThrow(/Refusing to write to production database "skillweave"/);

    const dryProd = resolveExplicitTargetMongoUri({ targetDb: 'skillweave', baseUri, dryRun: true });
    expect(dryProd.targetDb).toBe('skillweave');
    expect(dryProd.isProduction).toBe(true);
    expect(dryProd.dryRun).toBe(true);

    const rehearsal = resolveExplicitTargetMongoUri({
      targetDb: 'skillweave_rehearsal',
      baseUri,
      dryRun: false,
    });
    expect(rehearsal.targetDb).toBe('skillweave_rehearsal');
    expect(rehearsal.isProduction).toBe(false);
    expect(rehearsal.targetUri).toBe(
      'mongodb+srv://user:pass@cluster.mongodb.net/skillweave_rehearsal?retryWrites=true'
    );

    const parsed = parseMigrationCliArgs([
      '--target-db=skillweave_rehearsal',
      '--dry-run',
      '--batch-size=100',
    ]);
    expect(parsed).toMatchObject({
      targetDb: 'skillweave_rehearsal',
      dryRun: true,
      confirmProduction: false,
      batchSize: 100,
    });
  });

  it('supports dry-run migration without calling bulkWrite or writing checkpoint files', async () => {
    const pgData = {
      User: [
        {
          id: 'u-1',
          name: 'Dry Run User',
          email: 'dry@example.com',
          password: '$2a$10$hash',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
      });
      spec.model.bulkWrite = jest.fn();
      spec.model.find = jest.fn(() => makeQuery([]));
      spec.model.findOne = jest.fn(() => makeQuery(null));
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-dryrun-${Date.now()}.json`);
    try {
      const { report } = await runMigration({
        pgClient: fakePgClient,
        dryRun: true,
        stateFile,
        logger: { log: jest.fn(), warn: jest.fn() },
      });
      const userReport = report.find((r) => r.table === 'User');
      expect(userReport.inserted).toBe(1);
      expect(userReport.dryRun).toBe(true);
      expect(fs.existsSync(stateFile)).toBe(false);
      for (const spec of TABLE_SPECS) {
        expect(spec.model.bulkWrite).not.toHaveBeenCalled();
      }
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
      }
    }
  });

  it('handles TTL-pruned RefreshTokens without false verification failures and computes authoritative PG counts', async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();
    const pgRows = {
      RefreshToken: [
        { id: 'rt-exp-1', token: 't1', userId: 'u-1', revoked: false, expiresAt: past, createdAt: past },
        { id: 'rt-exp-2', token: 't2', userId: 'u-1', revoked: true, expiresAt: past, createdAt: past },
        { id: 'rt-live', token: 't3', userId: 'u-1', revoked: false, expiresAt: future, createdAt: past },
      ],
    };

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        countDocuments: spec.model.countDocuments,
        findById: spec.model.findById,
        findOne: spec.model.findOne,
        distinct: spec.model.distinct,
      });
      if (spec.pgTable === 'RefreshToken') {
        spec.model.countDocuments = jest.fn(async (filter = {}) => (filter.expiresAt ? 1 : 1));
        spec.model.findById = jest.fn((id) =>
          makeQuery(
            id === 'rt-live'
              ? { _id: 'rt-live', token: 't3', userId: 'u-1', revoked: false, expiresAt: new Date(future), createdAt: new Date(past) }
              : null
          )
        );
        spec.model.findOne = jest.fn(() => makeQuery(null));
      } else {
        spec.model.countDocuments = jest.fn(async () => 0);
        spec.model.findById = jest.fn(() => makeQuery(null));
        spec.model.findOne = jest.fn(() => makeQuery(null));
      }
      spec.model.distinct = jest.fn(async () => []);
    }

    const fakePgClient = {
      query: jest.fn(async (sql) => {
        if (sql === 'BEGIN READ ONLY' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgRows[table] || [];
        if (sql.includes('COUNT(*)') && sql.includes('"expiresAt" > NOW()')) {
          return { rows: [{ count: 1 }] };
        }
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        return { rows };
      }),
    };

    try {
      const counts = await getAuthoritativePostgresCounts(fakePgClient);
      expect(counts.total).toBe(3);
      expect(counts.counts.find((c) => c.table === 'RefreshToken')).toEqual({
        table: 'RefreshToken',
        count: 3,
        unexpiredCount: 1,
        expiredCount: 2,
      });

      const report = await verifyMigration({ pgClient: fakePgClient });
      const rtReport = report.find((r) => r.table === 'RefreshToken');
      expect(rtReport.status).toBe('PASS');
      expect(rtReport.sourceCount).toBe(3);
      expect(rtReport.unexpiredSourceCount).toBe(1);
      expect(rtReport.expiredSourceCount).toBe(2);
      expect(rtReport.destinationUnexpiredCount).toBe(1);
      expect(rtReport.expiredMissingSamples).toBe(2);
      expect(rtReport.missingSamples).toBe(0);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.countDocuments = orig.countDocuments;
        spec.model.findById = orig.findById;
        spec.model.findOne = orig.findOne;
        spec.model.distinct = orig.distinct;
      }
    }
  });

  it('performs read-only conflict inspection detecting same-ID conflicts, unique collisions, and PG/Mongo-only records', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    const pgRows = {
      User: [
        { id: 'u-same', name: 'PG Name', email: 'same@example.com', password: '$2a$10$pgHash', createdAt: t0, updatedAt: t0 },
        { id: 'u-pg-email', name: 'Email Collision', email: 'shared@example.com', password: '$2a$10$h2', createdAt: t0, updatedAt: t0 },
        { id: 'u-pg-only', name: 'Only PG', email: 'pgonly@example.com', password: '$2a$10$h3', createdAt: t0, updatedAt: t0 },
      ],
      CollaborationRequest: [
        { id: 'cr-1', senderId: 'u-same', receiverId: 'u-pg-only', status: 'PENDING', createdAt: t0, updatedAt: t0 },
        { id: 'cr-2', senderId: 'u-pg-only', receiverId: 'u-same', status: 'PENDING', createdAt: t0, updatedAt: t0 },
      ],
    };

    const mongoData = {
      User: [
        { _id: 'u-same', name: 'Atlas Name', email: 'same@example.com', password: '$2a$10$atlasHash', createdAt: new Date(t0), updatedAt: new Date(t0) },
        { _id: 'u-atlas-email', name: 'Email Collision', email: 'shared@example.com', password: '$2a$10$h2', createdAt: new Date(t0), updatedAt: new Date(t0) },
        { _id: 'u-atlas-only', name: 'Only Atlas', email: 'atlasonly@example.com', password: '$2a$10$h4', createdAt: new Date(t0), updatedAt: new Date(t0) },
      ],
      CollaborationRequest: [],
    };

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, { find: spec.model.find });
      spec.model.find = jest.fn(() => makeQuery(mongoData[spec.pgTable] || []));
    }

    const fakePgClient = {
      query: jest.fn(async (sql) => {
        if (sql === 'BEGIN READ ONLY' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        return { rows: pgRows[table] || [] };
      }),
    };

    try {
      const inspection = await inspectMigrationConflicts({ pgClient: fakePgClient });
      const userTable = inspection.tables.find((t) => t.table === 'User');
      expect(userTable.sameIdConflicting).toBe(1);
      expect(userTable.sameIdConflicts[0].differingFields).toEqual(['name', 'password']);
      expect(userTable.uniqueKeyCollisionsCount).toBe(1);
      expect(userTable.uniqueKeyCollisions[0].pgId).toBe('u-pg-email');
      expect(userTable.uniqueKeyCollisions[0].mongoId).toBe('u-atlas-email');
      expect(userTable.uniqueKeyCollisions[0].resolutionStatus).toBe('UNRESOLVED_SEPARATE_OR_COLLIDING_USER');
      expect(userTable.sourceOnlyCount).toBe(1);
      expect(userTable.destinationOnlyCount).toBe(1);

      const crTable = inspection.tables.find((t) => t.table === 'CollaborationRequest');
      expect(crTable.pgDuplicateUniqueKeysCount).toBe(1);
    } finally {
      for (const spec of TABLE_SPECS) {
        spec.model.find = originals.get(spec.pgTable).find;
      }
    }
  });
});

describe('Test URI Rewriting & Verification Key-Order Resilience', () => {
  it('rewrites MongoDB URIs safely with and without an explicit database path', () => {
    expect(buildTestMongoUri('mongodb+srv://user:pass@cluster.mongodb.net/skillweave?retryWrites=true')).toBe(
      'mongodb+srv://user:pass@cluster.mongodb.net/skillweave_test?retryWrites=true'
    );
    expect(buildTestMongoUri('mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true')).toBe(
      'mongodb+srv://user:pass@cluster.mongodb.net/skillweave_test?retryWrites=true'
    );
    expect(buildTestMongoUri('mongodb://127.0.0.1:27017/skillweave_test')).toBe(
      'mongodb://127.0.0.1:27017/skillweave_test'
    );
  });

  it('verifies ProfileAnalysis JSON objects independent of key ordering', async () => {
    const originals = new Map();
    const pgRows = {
      ProfileAnalysis: [
        {
          id: 'pa-1',
          userId: 'u-1',
          targetRole: 'Engineer',
          inputSnapshot: { b: 2, a: 1 },
          analysisResult: { nested: { y: 'yes', x: 'no' } },
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };

    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        countDocuments: spec.model.countDocuments,
        findById: spec.model.findById,
        distinct: spec.model.distinct,
      });
      const rows = pgRows[spec.pgTable] || [];
      spec.model.countDocuments = jest.fn(async () => rows.length);
      spec.model.distinct = jest.fn(async () => []);
      spec.model.findById = jest.fn(() =>
        makeQuery(
          spec.pgTable === 'ProfileAnalysis'
            ? {
                _id: 'pa-1',
                userId: 'u-1',
                targetRole: 'Engineer',
                inputSnapshot: { a: 1, b: 2 },
                analysisResult: { nested: { x: 'no', y: 'yes' } },
                createdAt: new Date('2026-01-01T00:00:00.000Z'),
              }
            : null
        )
      );
    }

    const fakePgClient = {
      query: jest.fn(async (sql) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgRows[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        return { rows };
      }),
    };

    try {
      const results = await verifyMigration({ pgClient: fakePgClient });
      const paResult = results.find((r) => r.table === 'ProfileAnalysis');
      expect(paResult.status).toBe('PASS');
      expect(paResult.mismatchedSamples).toBe(0);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.countDocuments = orig.countDocuments;
        spec.model.findById = orig.findById;
        spec.model.distinct = orig.distinct;
      }
    }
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
    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      insertedByTable.set(spec.pgTable, []);
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
      });
      spec.model.find = jest.fn(() => makeQuery([]));
      spec.model.findOne = jest.fn(() => makeQuery(null));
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
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });

  it('reports same-ID content conflicts, unique-key collisions, and orphan references without overwriting Atlas records', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    const pgData = {
      User: [
        { id: 'u-conflict', name: 'PG Name', email: 'same@example.com', password: '$2a$10$pgHash', createdAt: t0, updatedAt: t0 },
        { id: 'u-email-dup', name: 'Dup Email', email: 'dup@example.com', password: '$2a$10$h2', createdAt: t0, updatedAt: t0 },
      ],
      Post: [
        { id: 'p-orphan', authorId: 'missing-user-id', content: 'Orphan post', createdAt: t0, updatedAt: t0 },
      ],
      CollaborationRequest: [
        { id: 'cr-pg-rev', senderId: 'u-conflict', receiverId: 'u-email-dup', status: 'PENDING', createdAt: t0, updatedAt: t0 },
      ],
    };

    const existingUsers = [
      { _id: 'u-conflict', name: 'Atlas Preserved', email: 'same@example.com', password: '$2a$10$atlasHash', createdAt: new Date(t0), updatedAt: new Date(t0) },
      { _id: 'u-atlas-dup', name: 'Dup Email', email: 'dup@example.com', password: '$2a$10$h2', createdAt: new Date(t0), updatedAt: new Date(t0) },
    ];

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
        findById: spec.model.findById,
      });
      spec.model.find = jest.fn((filter = {}) => {
        if (spec.pgTable === 'User') {
          const ids = filter._id?.$in || [];
          return makeQuery(existingUsers.filter((u) => ids.includes(u._id)));
        }
        return makeQuery([]);
      });
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.findById = jest.fn(() => makeQuery(null));
      spec.model.bulkWrite = jest.fn(async (ops) => {
        if (spec.pgTable === 'User') {
          const dupErr = new Error('E11000 duplicate key');
          dupErr.writeErrors = [{ index: 1, code: 11000 }];
          dupErr.result = { upsertedCount: 0 };
          throw dupErr;
        }
        return { upsertedCount: ops.length };
      });
    }

    const userSpec = TABLE_SPECS.find((s) => s.pgTable === 'User');
    userSpec.model.findOne = jest.fn((filter = {}) =>
      makeQuery(filter.email === 'dup@example.com' ? { _id: 'u-atlas-dup' } : null)
    );
    const crSpec = TABLE_SPECS.find((s) => s.pgTable === 'CollaborationRequest');
    // Simulate existing Atlas CollaborationRequest with unbackfilled pairKey: null in reverse direction
    crSpec.model.findOne = jest.fn(() => makeQuery({ _id: 'cr-atlas-existing' }));
    const postSpec = TABLE_SPECS.find((s) => s.pgTable === 'Post');

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const logger = { log: jest.fn(), warn: jest.fn() };
    try {
      // 1. Without explicit approval, unresolved email collisions MUST halt before child tables
      await expect(
        runMigration({ pgClient: fakePgClient, batchSize: 10, logger })
      ).rejects.toThrow('Halting migration before child tables');
      expect(postSpec.model.bulkWrite).not.toHaveBeenCalled();

      // 2. Dry-run reports the unresolved User collision clearly without throwing
      const dryRunResult = await runMigration({
        pgClient: fakePgClient,
        batchSize: 10,
        dryRun: true,
        logger,
      });
      const dryUser = dryRunResult.report.find((r) => r.table === 'User');
      expect(dryUser.conflicts.map((c) => c.type)).toEqual([
        'SAME_ID_CONTENT_CONFLICT',
        'UNRESOLVED_USER_IDENTITY_COLLISION',
      ]);

      // 3. With explicit approved userIdMap, FKs remap and existing Atlas records + unbackfilled bidirectional requests are preserved
      userSpec.model.bulkWrite = jest.fn(async () => ({ upsertedCount: 0 }));
      const { report, idMap } = await runMigration({
        pgClient: fakePgClient,
        batchSize: 10,
        userIdMap: { 'u-email-dup': 'u-atlas-dup' },
        logger,
      });
      const userReport = report.find((r) => r.table === 'User');
      expect(userReport.conflictsCount).toBe(1);
      expect(userReport.conflicts[0].type).toBe('SAME_ID_CONTENT_CONFLICT');
      expect(userReport.conflicts[0].differingFields).toEqual(['name', 'password']);
      expect(idMap.User['u-email-dup']).toBe('u-atlas-dup');

      const crReport = report.find((r) => r.table === 'CollaborationRequest');
      expect(crReport.skippedDuplicates).toBe(1);
      expect(crReport.conflicts[0].type).toBe('UNIQUE_KEY_CONFLICT');
      expect(crSpec.model.bulkWrite).not.toHaveBeenCalled();

      const postReport = report.find((r) => r.table === 'Post');
      expect(postReport.failed).toBe(1);
      expect(postReport.inserted).toBe(0);
      expect(postSpec.model.bulkWrite).not.toHaveBeenCalled();
      expect(postReport.conflicts).toEqual([
        expect.objectContaining({
          type: 'ORPHAN_REFERENCE',
          field: 'authorId',
          missingParentId: 'missing-user-id',
          parentTable: 'User',
        }),
      ]);
      expect(logger.warn).toHaveBeenCalled();
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
        spec.model.findById = orig.findById;
      }
    }
  });

  it('resumes an interrupted multi-batch migration from saved offset without duplicating earlier rows', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    const pgData = {
      User: [
        { id: 'u-1', name: 'One', email: 'u1@example.com', password: 'h1', createdAt: t0, updatedAt: t0 },
        { id: 'u-2', name: 'Two', email: 'u2@example.com', password: 'h2', createdAt: t0, updatedAt: t0 },
      ],
    };

    const persisted = [];
    const originals = new Map();
    let failOnSecondBatch = true;
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
      });
      spec.model.find = jest.fn(() => makeQuery([]));
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.bulkWrite = jest.fn(async (ops) => {
        if (spec.pgTable === 'User' && persisted.length === 1 && failOnSecondBatch) {
          failOnSecondBatch = false;
          throw new Error('Simulated network interruption');
        }
        for (const op of ops) persisted.push(op.updateOne.update.$setOnInsert._id);
        return { upsertedCount: ops.length };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-resume-test-${Date.now()}.json`);
    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      await expect(
        runMigration({ pgClient: fakePgClient, batchSize: 1, stateFile, resume: false, logger: silentLogger })
      ).rejects.toThrow('Simulated network interruption');

      expect(persisted).toEqual(['u-1']);
      const { report } = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: true,
        logger: silentLogger,
      });
      expect(persisted).toEqual(['u-1', 'u-2']);
      const userReport = report.find((r) => r.table === 'User');
      expect(userReport.inserted).toBe(1);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });

  it('preserves separate User IDs via explicit userEmailMap, skips expired RefreshTokens, and passes verifyMigration', async () => {
    const t0 = '2026-10-01T00:00:00.000Z';
    const past = '2026-11-01T00:00:00.000Z';
    const future = new Date(Date.now() + 86400000).toISOString();

    const pgData = {
      User: [
        { id: 'fd3616d5-f0cc-4034-bb87-220c5a71c713', name: 'Prem', email: 'theakshit01@gmail.com', password: '$2a$10$pgPremHash', createdAt: t0, updatedAt: t0 },
        { id: '966efe4e-ebaa-47c4-b2e4-a8203cb81a3f', name: 'Avni Varma', email: 'avni.verma@gmail.com', password: '$2a$10$pgVarmaHash', createdAt: t0, updatedAt: t0 },
      ],
      Notification: [
        { id: '1e4728b8-ddab-456a-a8ba-aa8c47f6e116', userId: 'fd3616d5-f0cc-4034-bb87-220c5a71c713', type: 'COLLABORATION_REQUEST', title: 'Req', content: 'Hi', isRead: false, createdAt: t0 },
      ],
      RefreshToken: [
        { id: 'rt-pg-exp', token: 'expired-tok', userId: 'fd3616d5-f0cc-4034-bb87-220c5a71c713', revoked: false, expiresAt: past, createdAt: t0 },
      ],
    };

    const mongoStore = new Map(TABLE_SPECS.map((s) => [s.pgTable, []]));
    mongoStore.get('User').push(
      { _id: 'acd5673b-cbdf-4d27-9b09-6379d4f73305', name: 'Avni', email: 'theakshit01@gmail.com', password: '$2a$10$atlasAvniHash', createdAt: new Date(t0), updatedAt: new Date(t0) },
      { _id: '074b4f80-c018-4bf5-bd25-4f7a420d5775', name: 'test', email: 'avni.verma@gmail.com', password: '$2a$10$atlasTestHash', createdAt: new Date(t0), updatedAt: new Date(t0) }
    );
    mongoStore.get('RefreshToken').push(
      { _id: 'rt-atlas-live', token: 'live-tok', userId: 'acd5673b-cbdf-4d27-9b09-6379d4f73305', revoked: false, expiresAt: new Date(future), createdAt: new Date(t0) }
    );

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
        findById: spec.model.findById,
        countDocuments: spec.model.countDocuments,
        distinct: spec.model.distinct,
      });
      spec.model.find = jest.fn((filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return makeQuery(list.filter((d) => ids.has(String(d._id))));
        }
        return makeQuery(list);
      });
      spec.model.findOne = jest.fn((filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        const match = list.find((d) =>
          Object.entries(filter).every(([k, v]) => String(d[k]) === String(v))
        );
        return makeQuery(match || null);
      });
      spec.model.findById = jest.fn((id) =>
        makeQuery(mongoStore.get(spec.pgTable).find((d) => String(d._id) === String(id)) || null)
      );
      spec.model.countDocuments = jest.fn(async (filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter.expiresAt?.$gt) return list.filter((d) => new Date(d.expiresAt) > filter.expiresAt.$gt).length;
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return list.filter((d) => ids.has(String(d._id))).length;
        }
        return list.length;
      });
      spec.model.distinct = jest.fn(async (field) => {
        return [...new Set(mongoStore.get(spec.pgTable).map((d) => d[field]).filter((v) => v != null))];
      });
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = mongoStore.get(spec.pgTable);
        let upserted = 0;
        for (const op of ops) {
          const doc = op.updateOne.update.$setOnInsert;
          if (!list.some((d) => String(d._id) === String(doc._id))) {
            list.push(doc);
            upserted++;
          }
        }
        return { upsertedCount: upserted };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        if (sql === 'BEGIN READ ONLY' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)') && sql.includes('"expiresAt" > NOW()')) return { rows: [{ count: 0 }] };
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        if (params.length === 2) return { rows: rows.slice(params[1], params[1] + params[0]) };
        if (params.length === 1) return { rows: rows.slice(0, params[0]) };
        return { rows };
      }),
    };

    const approvedEmailMap = {
      'fd3616d5-f0cc-4034-bb87-220c5a71c713': 'prem.verified@example.org',
      '966efe4e-ebaa-47c4-b2e4-a8203cb81a3f': 'varma.verified@example.org',
    };
    const silentLogger = { log: jest.fn(), warn: jest.fn() };

    try {
      const { report } = await runMigration({
        pgClient: fakePgClient,
        userEmailMap: approvedEmailMap,
        logger: silentLogger,
      });

      const userReport = report.find((r) => r.table === 'User');
      expect(userReport.inserted).toBe(2);
      expect(mongoStore.get('User')).toHaveLength(4);
      expect(mongoStore.get('User').find((u) => u._id === 'fd3616d5-f0cc-4034-bb87-220c5a71c713').email).toBe(
        'prem.verified@example.org'
      );
      expect(mongoStore.get('User').find((u) => u._id === 'acd5673b-cbdf-4d27-9b09-6379d4f73305').email).toBe(
        'theakshit01@gmail.com'
      );
      expect(mongoStore.get('Notification')[0].userId).toBe('fd3616d5-f0cc-4034-bb87-220c5a71c713');

      const rtReport = report.find((r) => r.table === 'RefreshToken');
      expect(rtReport.inserted).toBe(0);
      expect(rtReport.skippedExpired).toBe(1);
      expect(mongoStore.get('RefreshToken')).toHaveLength(1);

      const verifyReport = await verifyMigration({
        pgClient: fakePgClient,
        userEmailMap: approvedEmailMap,
      });
      expect(verifyReport.every((r) => r.status === 'PASS')).toBe(true);
      expect(verifyReport.find((r) => r.table === 'User').mismatchedSamples).toBe(0);

      // Without userEmailMap, verifyMigration detects the email discrepancy cleanly
      const verifyWithoutOverride = await verifyMigration({ pgClient: fakePgClient });
      expect(verifyWithoutOverride.find((r) => r.table === 'User').mismatchedSamples).toBe(2);

      expect(() =>
        normalizeAndValidateUserEmailMap({
          'u-1': 'same@example.org',
          'u-2': 'SAME@example.org',
        })
      ).toThrow('Duplicate override email');
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
        spec.model.findById = orig.findById;
        spec.model.countDocuments = orig.countDocuments;
        spec.model.distinct = orig.distinct;
      }
    }
  });
});

describe('Security, Validation & Concurrency Hardening', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects oversized matching preference arrays with clear 400 validation errors', async () => {
    const token = makeToken('u1');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u1', name: 'Alice' }));

    const tooManyTopics = Array.from({ length: 51 }, (_, i) => `Topic-${i}`);
    const res = await request(app)
      .put('/api/matching/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ topics: tooManyTopics });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('topics cannot exceed 50 items');
  });

  it('recovers cleanly from E11000 duplicate-key race when upserting new topics', async () => {
    const token = makeToken('u1');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u1', name: 'Alice' }));
    mockTopic.find.mockReturnValueOnce(makeQuery([]));
    const dupErr = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    mockTopic.findOneAndUpdate.mockReturnValueOnce({
      lean: jest.fn(async () => {
        throw dupErr;
      }),
    });
    mockTopic.findOne.mockReturnValueOnce(makeQuery({ _id: 't-race', name: 'Rust' }));
    mockUserTopic.deleteMany.mockResolvedValueOnce({});
    mockUserTopic.insertMany.mockResolvedValueOnce([]);
    mockCollaborationPreference.findOneAndUpdate.mockReturnValueOnce(
      makeQuery({ _id: 'pref-1', userId: 'u1' })
    );

    const res = await request(app)
      .put('/api/matching/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ topics: ['  Rust  ', 'Rust', ''] });

    expect(res.status).toBe(200);
    expect(mockTopic.findOne).toHaveBeenCalledWith({ name: 'Rust' });
    expect(mockUserTopic.insertMany).toHaveBeenCalledWith([{ userId: 'u1', topicId: 't-race' }]);
  });

  it('rejects invalid GitHub usernames before calling external GitHub API', async () => {
    const res = await request(app).get('/api/github/invalid..user!');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid GitHub username format');
  });

  it('batches isLiked on GET /api/posts when authenticated', async () => {
    const token = makeToken('u-reader');
    mockUser.findById.mockReturnValueOnce(makeQuery({ _id: 'u-reader', name: 'Reader' }));
    mockPost.find.mockReturnValueOnce(
      makeQuery([
        { _id: 'p1', authorId: 'u1', content: 'One' },
        { _id: 'p2', authorId: 'u1', content: 'Two' },
      ])
    );
    mockPost.countDocuments.mockResolvedValueOnce(2);
    mockUser.find.mockReturnValueOnce(makeQuery([{ _id: 'u1', name: 'Alice' }]));
    mockProfile.find.mockReturnValueOnce(makeQuery([]));
    mockLike.aggregate.mockResolvedValueOnce([{ _id: 'p1', count: 3 }]);
    mockComment.aggregate.mockResolvedValueOnce([]);
    mockLike.find.mockReturnValueOnce(makeQuery([{ postId: 'p1' }]));

    const res = await request(app)
      .get('/api/posts')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.posts.find((p) => p.id === 'p1')?.isLiked).toBe(true);
    expect(res.body.posts.find((p) => p.id === 'p2')?.isLiked).toBe(false);
  });
});

describe('Risk-Based Migration Safety & Data Integrity Regression Suite', () => {
  it('enforces explicit isolated DB allowlist and protects unknown and production databases', () => {
    const baseUri = 'mongodb+srv://user:pass@cluster.mongodb.net/skillweave?retryWrites=true';

    expect(() =>
      resolveExplicitTargetMongoUri({ targetDb: 'prod_test', baseUri, dryRun: false, confirmProduction: false })
    ).toThrow(/Refusing to write to production database "prod_test"/);

    expect(() =>
      resolveExplicitTargetMongoUri({ targetDb: 'customer_rehearsal', baseUri, dryRun: false, confirmProduction: false })
    ).toThrow(/Refusing to write to production database "customer_rehearsal"/);

    expect(() =>
      resolveExplicitTargetMongoUri({ targetDb: 'analytics_unknown', baseUri, dryRun: false, confirmProduction: false })
    ).toThrow(/Refusing to write to production database "analytics_unknown"/);

    expect(() =>
      resolveExplicitTargetMongoUri({ targetDb: 'skillweave', baseUri, dryRun: false, confirmProduction: false })
    ).toThrow(/Refusing to write to production database "skillweave"/);

    const allowedProdConfirmed = resolveExplicitTargetMongoUri({
      targetDb: 'skillweave',
      baseUri,
      dryRun: false,
      confirmProduction: true,
    });
    expect(allowedProdConfirmed.isProduction).toBe(true);
    expect(allowedProdConfirmed.targetDb).toBe('skillweave');

    const allowedDryRun = resolveExplicitTargetMongoUri({ targetDb: 'skillweave', baseUri, dryRun: true });
    expect(allowedDryRun.isProduction).toBe(true);
    expect(allowedDryRun.dryRun).toBe(true);

    const allowedTest = resolveExplicitTargetMongoUri({ targetDb: 'skillweave_test', baseUri, dryRun: false });
    expect(allowedTest.isProduction).toBe(false);
    const allowedRehearsal = resolveExplicitTargetMongoUri({ targetDb: 'skillweave_rehearsal', baseUri, dryRun: false });
    expect(allowedRehearsal.isProduction).toBe(false);
  });

  it('rejects duplicate, nonexistent, and contradictory user identity mappings', async () => {
    expect(() =>
      normalizeAndValidateUserIdMap({
        'pg-1': 'atlas-same',
        'pg-2': 'atlas-same',
      })
    ).toThrow(/Ambiguous userIdMap/);

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, { find: spec.model.find });
      spec.model.find = jest.fn(() => makeQuery([]));
    }
    const fakePgClient = { query: jest.fn(async () => ({ rows: [{ count: 0 }] })) };
    const silentLogger = { log: jest.fn(), warn: jest.fn() };

    try {
      await expect(
        runMigration({
          pgClient: fakePgClient,
          userIdMap: { 'pg-1': 'nonexistent-atlas-id' },
          logger: silentLogger,
        })
      ).rejects.toThrow(/target user does not exist in MongoDB/);

      await expect(
        runMigration({
          pgClient: fakePgClient,
          userIdMap: { 'pg-1': 'atlas-1' },
          userEmailMap: { 'pg-1': 'new@example.com' },
          logger: silentLogger,
        })
      ).rejects.toThrow(/Conflicting mappings for source user "pg-1"/);
    } finally {
      for (const spec of TABLE_SPECS) {
        spec.model.find = originals.get(spec.pgTable).find;
      }
    }
  });

  it('keeps failed batches retryable on resume, does not mark failed tables done, and blocks dependent child tables', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    let failSecondUser = true;
    const pgData = {
      User: [
        { id: 'u-good', name: 'Good', email: 'good@example.com', password: 'h1', createdAt: t0, updatedAt: t0 },
        { id: 'u-flaky', name: 'Flaky', email: 'flaky@example.com', password: 'h2', createdAt: t0, updatedAt: t0 },
      ],
      Profile: [
        { id: 'prof-1', userId: 'u-good', bio: 'Bio', createdAt: t0, updatedAt: t0 },
      ],
    };

    const mongoStore = new Map(TABLE_SPECS.map((s) => [s.pgTable, []]));
    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
        findById: spec.model.findById,
        create: spec.model.create,
      });
      spec.model.find = jest.fn((filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return makeQuery(list.filter((d) => ids.has(String(d._id))));
        }
        return makeQuery([]);
      });
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.findById = jest.fn((id) =>
        makeQuery(mongoStore.get(spec.pgTable).find((d) => String(d._id) === String(id)) || null)
      );
      spec.model.create = jest.fn(async (docOrDocs) => {
        const items = Array.isArray(docOrDocs) ? docOrDocs : [docOrDocs];
        mongoStore.get(spec.pgTable).push(...items);
        return docOrDocs;
      });
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = mongoStore.get(spec.pgTable);
        if (spec.pgTable === 'User' && failSecondUser && ops.some((o) => o.updateOne.update.$setOnInsert._id === 'u-flaky')) {
          failSecondUser = false;
          const err = new Error('Write failure on u-flaky');
          err.writeErrors = [{ index: 0, code: 9999, errmsg: 'transient fail' }];
          err.result = { upsertedCount: 0 };
          spec.model.create = jest.fn(async () => {
            throw new Error('transient create error');
          });
          throw err;
        }
        let upserted = 0;
        for (const op of ops) {
          const doc = op.updateOne.update.$setOnInsert;
          if (!list.some((d) => String(d._id) === String(doc._id))) {
            list.push(doc);
            upserted++;
          }
        }
        return { upsertedCount: upserted };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-fail-resume-${Date.now()}.json`);
    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      const firstRun = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: false,
        logger: silentLogger,
      });

      expect(firstRun.summary.hasBlockingFailures).toBe(true);
      const firstUserReport = firstRun.report.find((r) => r.table === 'User');
      const firstProfileReport = firstRun.report.find((r) => r.table === 'Profile');
      expect(firstUserReport.failed).toBe(1);
      expect(firstProfileReport.blockedByParentFailure).toBe(true);
      expect(mongoStore.get('Profile')).toHaveLength(0);

      const savedState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      expect(savedState.completedTables.User.done).toBe(false);
      expect(savedState.completedTables.User.offset).toBe(1);

      // Restore normal create behavior and resume: u-flaky MUST be retried and Profile unblocked
      const userSpec = TABLE_SPECS.find((s) => s.pgTable === 'User');
      userSpec.model.create = originals.get('User').create;

      const resumeRun = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: true,
        logger: silentLogger,
      });

      expect(resumeRun.summary.hasBlockingFailures).toBe(false);
      expect(mongoStore.get('User').map((u) => u._id)).toEqual(['u-good', 'u-flaky']);
      expect(mongoStore.get('Profile')).toHaveLength(1);
      const finalState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      expect(finalState.completedTables.User.done).toBe(true);
      expect(finalState.completedTables.Profile.done).toBe(true);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
        spec.model.findById = orig.findById;
        spec.model.create = orig.create;
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });

  it('supports nullable FKs, handles multi-level self-referencing Comments, and never reports expired tokens as failures', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    const past = '2025-01-01T00:00:00.000Z';
    const pgData = {
      User: [
        { id: 'u-1', name: 'Alice', email: 'alice@example.com', password: 'h1', createdAt: t0, updatedAt: t0 },
      ],
      Post: [
        { id: 'p-1', authorId: 'u-1', content: 'Hello', createdAt: t0, updatedAt: t0 },
      ],
      Comment: [
        // Out-of-order grandchild -> parent -> root within batch to exercise intra-batch self-ref topological resolution
        { id: 'c-grand', postId: 'p-1', authorId: 'u-1', parentCommentId: 'c-child', content: 'Grandchild', createdAt: t0, updatedAt: t0 },
        { id: 'c-child', postId: 'p-1', authorId: 'u-1', parentCommentId: 'c-root', content: 'Child', createdAt: t0, updatedAt: t0 },
        { id: 'c-root', postId: 'p-1', authorId: 'u-1', parentCommentId: null, content: 'Root', createdAt: t0, updatedAt: t0 },
        { id: 'c-orphan-reply', postId: 'p-1', authorId: 'u-1', parentCommentId: 'missing-parent', content: 'Broken', createdAt: t0, updatedAt: t0 },
      ],
      CollaborationRequest: [
        { id: 'cr-1', senderId: 'u-1', receiverId: 'u-1', status: 'ACCEPTED', createdAt: t0, updatedAt: t0 },
      ],
      Task: [
        { id: 'task-nullable', workspaceId: 'cr-1', roomId: null, assigneeId: null, creatorId: 'u-1', title: 'Nullable OK', createdAt: t0, updatedAt: t0 },
      ],
      RefreshToken: [
        { id: 'rt-exp', token: 'old', userId: 'u-1', revoked: false, expiresAt: past, createdAt: t0 },
      ],
    };

    const mongoStore = new Map(TABLE_SPECS.map((s) => [s.pgTable, []]));
    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
      });
      spec.model.find = jest.fn(() => makeQuery([]));
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = mongoStore.get(spec.pgTable);
        for (const op of ops) list.push(op.updateOne.update.$setOnInsert);
        return { upsertedCount: ops.length };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      const { report, summary } = await runMigration({
        pgClient: fakePgClient,
        batchSize: 10,
        logger: silentLogger,
      });

      expect(mongoStore.get('Comment').map((c) => c._id)).toEqual(['c-root', 'c-child', 'c-grand']);
      expect(mongoStore.get('Task')).toHaveLength(1);
      expect(mongoStore.get('Task')[0].assigneeId).toBeNull();
      expect(mongoStore.get('Task')[0].roomId).toBeNull();

      const commentReport = report.find((r) => r.table === 'Comment');
      expect(commentReport.inserted).toBe(3);
      expect(commentReport.failed).toBe(1);
      expect(summary.hasBlockingFailures).toBe(true);
      expect(summary.totalFailed).toBe(1);
      expect(summary.totalSkippedExpired).toBe(1);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
      }
    }
  });

  it('blocks later-batch child when parent fails in an earlier batch, preserves prior batches, and completes on resume', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    let failRootParentOnce = true;
    const pgData = {
      User: [{ id: 'u-1', name: 'Alice', email: 'alice@example.com', password: 'h1', createdAt: t0, updatedAt: t0 }],
      Post: [{ id: 'p-1', authorId: 'u-1', content: 'Hello', createdAt: t0, updatedAt: t0 }],
      Comment: [
        { id: 'c-root-ok', postId: 'p-1', authorId: 'u-1', parentCommentId: null, content: 'Root OK', createdAt: t0, updatedAt: t0 },
        { id: 'c-root-fail', postId: 'p-1', authorId: 'u-1', parentCommentId: null, content: 'Root Fail', createdAt: t0, updatedAt: t0 },
        { id: 'c-child-of-fail', postId: 'p-1', authorId: 'u-1', parentCommentId: 'c-root-fail', content: 'Child', createdAt: t0, updatedAt: t0 },
      ],
    };

    const mongoStore = new Map(TABLE_SPECS.map((s) => [s.pgTable, []]));
    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
        findById: spec.model.findById,
        create: spec.model.create,
      });
      spec.model.find = jest.fn((filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return makeQuery(list.filter((d) => ids.has(String(d._id))));
        }
        return makeQuery([]);
      });
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.findById = jest.fn((id) =>
        makeQuery(mongoStore.get(spec.pgTable).find((d) => String(d._id) === String(id)) || null)
      );
      spec.model.create = jest.fn(async (docOrDocs) => {
        const items = Array.isArray(docOrDocs) ? docOrDocs : [docOrDocs];
        mongoStore.get(spec.pgTable).push(...items);
        return docOrDocs;
      });
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = mongoStore.get(spec.pgTable);
        if (
          spec.pgTable === 'Comment' &&
          failRootParentOnce &&
          ops.some((o) => o.updateOne.update.$setOnInsert._id === 'c-root-fail')
        ) {
          failRootParentOnce = false;
          const err = new Error('Transient comment write error');
          err.writeErrors = [{ index: 0, code: 9999, errmsg: 'transient' }];
          err.result = { upsertedCount: 0 };
          spec.model.create = jest.fn(async () => {
            throw new Error('Transient comment create error');
          });
          throw err;
        }
        let upserted = 0;
        for (const op of ops) {
          const doc = op.updateOne.update.$setOnInsert;
          if (!list.some((d) => String(d._id) === String(doc._id))) {
            list.push(doc);
            upserted++;
          }
        }
        return { upsertedCount: upserted };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-parent-batch-${Date.now()}.json`);
    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      const firstRun = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: false,
        logger: silentLogger,
      });

      expect(firstRun.summary.hasBlockingFailures).toBe(true);
      // Batch 0 preserved; c-root-fail failed; Batch 2 c-child-of-fail NOT inserted with broken relationship
      expect(mongoStore.get('Comment').map((c) => c._id)).toEqual(['c-root-ok']);
      const firstCommentReport = firstRun.report.find((r) => r.table === 'Comment');
      expect(firstCommentReport.failed).toBe(2);
      expect(firstCommentReport.conflicts).toEqual([
        expect.objectContaining({
          type: 'ORPHAN_REFERENCE',
          rowId: 'c-child-of-fail',
          field: 'parentCommentId',
          missingParentId: 'c-root-fail',
        }),
      ]);

      const savedState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      expect(savedState.completedTables.Comment.done).toBe(false);
      expect(savedState.completedTables.Comment.offset).toBe(1);

      const commentSpec = TABLE_SPECS.find((s) => s.pgTable === 'Comment');
      commentSpec.model.create = originals.get('Comment').create;

      const resumeRun = await runMigration({
        pgClient: fakePgClient,
        batchSize: 1,
        stateFile,
        resume: true,
        logger: silentLogger,
      });

      expect(resumeRun.summary.hasBlockingFailures).toBe(false);
      expect(mongoStore.get('Comment').map((c) => c._id)).toEqual([
        'c-root-ok',
        'c-root-fail',
        'c-child-of-fail',
      ]);
      const finalState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      expect(finalState.completedTables.Comment.done).toBe(true);
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
        spec.model.findById = orig.findById;
        spec.model.create = orig.create;
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });

  it('prefers explicit userIdMap over stale checkpoint mapping and preserves previously saved mappings on resume', async () => {
    const t0 = '2026-01-01T00:00:00.000Z';
    const pgData = {
      User: [
        { id: 'pg-u1', name: 'One', email: 'one@example.com', password: 'h1', createdAt: t0, updatedAt: t0 },
        { id: 'pg-u2', name: 'Two', email: 'two@example.com', password: 'h2', createdAt: t0, updatedAt: t0 },
      ],
      Profile: [
        { id: 'prof-1', userId: 'pg-u1', bio: 'Bio 1', createdAt: t0, updatedAt: t0 },
        { id: 'prof-2', userId: 'pg-u2', bio: 'Bio 2', createdAt: t0, updatedAt: t0 },
      ],
    };

    const mongoStore = new Map(TABLE_SPECS.map((s) => [s.pgTable, []]));
    mongoStore.get('User').push(
      { _id: 'atlas-fresh', name: 'One', email: 'one@example.com', password: 'h1', createdAt: t0, updatedAt: t0 },
      { _id: 'atlas-saved', name: 'Two', email: 'two@example.com', password: 'h2', createdAt: t0, updatedAt: t0 }
    );

    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
        findById: spec.model.findById,
        countDocuments: spec.model.countDocuments,
        distinct: spec.model.distinct,
      });
      spec.model.find = jest.fn((filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return makeQuery(list.filter((d) => ids.has(String(d._id))));
        }
        return makeQuery([]);
      });
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.findById = jest.fn((id) =>
        makeQuery(mongoStore.get(spec.pgTable).find((d) => String(d._id) === String(id)) || null)
      );
      spec.model.countDocuments = jest.fn(async (filter = {}) => {
        const list = mongoStore.get(spec.pgTable);
        if (filter._id?.$in) {
          const ids = new Set(filter._id.$in.map(String));
          return list.filter((d) => ids.has(String(d._id))).length;
        }
        return list.length;
      });
      spec.model.distinct = jest.fn(async (field) => [
        ...new Set(mongoStore.get(spec.pgTable).map((d) => d[field]).filter((v) => v !== null && v !== undefined)),
      ]);
      spec.model.bulkWrite = jest.fn(async (ops) => {
        const list = mongoStore.get(spec.pgTable);
        for (const op of ops) list.push(op.updateOne.update.$setOnInsert);
        return { upsertedCount: ops.length };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        if (params.length >= 2) {
          const [limit, offset] = params;
          return { rows: rows.slice(offset, offset + limit) };
        }
        return { rows: rows.slice(0, params[0] || rows.length) };
      }),
    };

    const stateFile = path.join(os.tmpdir(), `skillweave-usermap-resume-${Date.now()}.json`);
    fs.writeFileSync(
      stateFile,
      JSON.stringify({
        completedTables: { User: { offset: 2, done: true, sourceCount: 2, failed: 0 } },
        idMap: { User: { 'pg-u1': 'atlas-stale', 'pg-u2': 'atlas-saved' } },
      })
    );

    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      const resumed = await runMigration({
        pgClient: fakePgClient,
        batchSize: 10,
        stateFile,
        resume: true,
        userIdMap: { 'pg-u1': 'atlas-fresh' },
        logger: silentLogger,
      });

      expect(resumed.summary.hasBlockingFailures).toBe(false);
      expect(resumed.idMap.User['pg-u1']).toBe('atlas-fresh');
      expect(resumed.idMap.User['pg-u2']).toBe('atlas-saved');
      expect(mongoStore.get('Profile').map((p) => p.userId)).toEqual(['atlas-fresh', 'atlas-saved']);

      const verifyReport = await verifyMigration({
        pgClient: fakePgClient,
        stateFile,
        userIdMap: { 'pg-u1': 'atlas-fresh' },
      });
      expect(verifyReport.find((r) => r.table === 'User').status).toBe('PASS');
      expect(verifyReport.find((r) => r.table === 'Profile').status).toBe('PASS');
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
        spec.model.findById = orig.findById;
        spec.model.countDocuments = orig.countDocuments;
        spec.model.distinct = orig.distinct;
      }
      if (fs.existsSync(stateFile)) fs.unlinkSync(stateFile);
    }
  });

  it('passes timestamps:false to bulkWrite and preserves historical createdAt/updatedAt without injecting $set.updatedAt', async () => {
    const { default: castBulkWrite } = await import(
      '../node_modules/mongoose/lib/helpers/model/castBulkWrite.js'
    );
    const historicalCreated = '2026-09-25T10:21:50.882Z';
    const historicalUpdated = '2026-10-02T10:42:26.736Z';
    const pgData = {
      User: [
        {
          id: 'u-hist-1',
          name: 'Hist User',
          email: 'hist@example.com',
          password: 'hash',
          createdAt: historicalCreated,
          updatedAt: historicalUpdated,
        },
      ],
      Skill: [{ id: 'skill-hist-1', name: 'HistoricalNode', createdAt: historicalCreated }],
      CollaborationRoom: [
        {
          id: 'room-hist-1',
          name: 'Historical Room',
          creatorId: 'u-hist-1',
          createdAt: historicalCreated,
          updatedAt: historicalUpdated,
        },
      ],
    };

    const capturedBulkCalls = [];
    const originals = new Map();
    for (const spec of TABLE_SPECS) {
      originals.set(spec.pgTable, {
        bulkWrite: spec.model.bulkWrite,
        find: spec.model.find,
        findOne: spec.model.findOne,
      });
      spec.model.find = jest.fn(() => makeQuery([]));
      spec.model.findOne = jest.fn(() => makeQuery(null));
      spec.model.bulkWrite = jest.fn(async (ops, opts) => {
        capturedBulkCalls.push({ table: spec.pgTable, specModel: spec.model, ops, opts });
        return { upsertedCount: ops.length };
      });
    }

    const fakePgClient = {
      query: jest.fn(async (sql, params = []) => {
        const table = sql.match(/FROM "([^"]+)"/)?.[1];
        const rows = pgData[table] || [];
        if (sql.includes('COUNT(*)')) return { rows: [{ count: rows.length }] };
        const [limit, offset] = params;
        return { rows: rows.slice(offset, offset + limit) };
      }),
    };

    const silentLogger = { log: jest.fn(), warn: jest.fn() };
    try {
      const { summary } = await runMigration({
        pgClient: fakePgClient,
        batchSize: 10,
        logger: silentLogger,
      });

      expect(summary.hasBlockingFailures).toBe(false);
      expect(capturedBulkCalls).toHaveLength(3);
      for (const call of capturedBulkCalls) {
        expect(call.opts).toEqual({ ordered: false, timestamps: false });
        for (const op of call.ops) {
          expect(op.updateOne.timestamps).toBe(false);
          if (!call.specModel?.schema) continue;
          const clonedOp = {
            updateOne: {
              ...op.updateOne,
              update: { $setOnInsert: { ...op.updateOne.update.$setOnInsert } },
            },
          };
          await new Promise((res, rej) =>
            castBulkWrite(call.specModel, clonedOp, call.opts)((err) => (err ? rej(err) : res()))
          );
          expect(clonedOp.updateOne.update.$set).toBeUndefined();
          expect(new Date(clonedOp.updateOne.update.$setOnInsert.createdAt).toISOString()).toBe(
            historicalCreated
          );
          if (call.table === 'CollaborationRoom') {
            expect(new Date(clonedOp.updateOne.update.$setOnInsert.updatedAt).toISOString()).toBe(
              historicalUpdated
            );
          }
        }
      }
    } finally {
      for (const spec of TABLE_SPECS) {
        const orig = originals.get(spec.pgTable);
        spec.model.bulkWrite = orig.bulkWrite;
        spec.model.find = orig.find;
        spec.model.findOne = orig.findOne;
      }
    }
  });
});
