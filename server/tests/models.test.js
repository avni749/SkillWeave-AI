import models from '../src/models/index.js';

const EXPECTED_MODELS = [
  'User',
  'Profile',
  'Skill',
  'UserSkill',
  'Topic',
  'UserTopic',
  'Domain',
  'UserDomain',
  'Post',
  'Comment',
  'Like',
  'Follow',
  'ProfileAnalysis',
  'CollaborationPreference',
  'CollaborationRequest',
  'RefreshToken',
  'Conversation',
  'Message',
  'CollaborationRoom',
  'CollaborationRoomMember',
  'TeamMessage',
  'Task',
  'Notification',
  'Issue',
  'IssueComment',
  'WorkspaceRepository',
  'MindMapNode',
];

describe('Mongoose Models Schema Validation', () => {
  it('registers all 27 migrated models', () => {
    expect(Object.keys(models).sort()).toEqual([...EXPECTED_MODELS].sort());
    for (const name of EXPECTED_MODELS) {
      expect(models[name]).toBeDefined();
      expect(models[name].schema).toBeDefined();
    }
  });

  it('uses UUID string _id with virtual id across all models', () => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const name of EXPECTED_MODELS) {
      const doc = new models[name]({});
      expect(typeof doc._id).toBe('string');
      expect(doc._id).toMatch(uuidRegex);
      expect(doc.id).toBe(doc._id);
    }
  });

  it('never exposes User.password in toJSON/toObject and marks password select: false', () => {
    expect(models.User.schema.path('password').options.select).toBe(false);

    const userDoc = new models.User({
      name: 'Ada Lovelace',
      email: 'ADA@Example.com',
      password: '$2a$10$hashedpasswordvalue',
    });

    expect(userDoc.email).toBe('ada@example.com');
    const json = userDoc.toJSON();
    const obj = userDoc.toObject();
    expect(json.password).toBeUndefined();
    expect(obj.password).toBeUndefined();
    expect(json.id).toBe(userDoc._id);
  });

  it('enforces required fields and enum constraints on Task, Issue, CollaborationRequest, and MindMapNode', async () => {
    const invalidTask = new models.Task({ title: 'Test', status: 'INVALID_STATUS', creatorId: 'u1' });
    await expect(invalidTask.validate()).rejects.toThrow();

    const validWorkspaceTask = new models.Task({ workspaceId: 'w1', title: 'Task 1', creatorId: 'u1' });
    await expect(validWorkspaceTask.validate()).resolves.toBeUndefined();

    const validRoomTask = new models.Task({ roomId: 'r1', title: 'Task 2', creatorId: 'u1' });
    await expect(validRoomTask.validate()).resolves.toBeUndefined();

    for (const validStatus of ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) {
      const validIssue = new models.Issue({
        workspaceId: 'w1',
        title: 'Bug',
        description: 'Desc',
        status: validStatus,
        creatorId: 'u1',
      });
      await expect(validIssue.validate()).resolves.toBeUndefined();
    }

    const invalidIssueStatus = new models.Issue({
      workspaceId: 'w1',
      title: 'Bug',
      description: 'Desc',
      status: 'INVALID_STATUS',
      creatorId: 'u1',
    });
    await expect(invalidIssueStatus.validate()).rejects.toThrow();

    const invalidIssue = new models.Issue({
      workspaceId: 'w1',
      title: 'Bug',
      description: 'Desc',
      priority: 'INVALID',
      creatorId: 'u1',
    });
    await expect(invalidIssue.validate()).rejects.toThrow();

    const reqForward = new models.CollaborationRequest({ senderId: 'u-b', receiverId: 'u-a' });
    const reqReverse = new models.CollaborationRequest({ senderId: 'u-a', receiverId: 'u-b' });
    await expect(reqForward.validate()).resolves.toBeUndefined();
    await expect(reqReverse.validate()).resolves.toBeUndefined();
    expect(reqForward.pairKey).toBe('u-a:u-b');
    expect(reqReverse.pairKey).toBe('u-a:u-b');

    const invalidReq = new models.CollaborationRequest({
      senderId: 'u1',
      receiverId: 'u2',
      status: 'UNKNOWN',
    });
    await expect(invalidReq.validate()).rejects.toThrow();

    const invalidNode = new models.MindMapNode({
      workspaceId: 'w1',
      title: 'Node',
      type: 'INVALID_NODE',
      createdBy: 'u1',
    });
    await expect(invalidNode.validate()).rejects.toThrow();
  });

  it('defines expected unique and compound indexes', () => {
    const hasIndex = (model, spec, unique = false) => {
      const indexes = model.schema.indexes();
      return indexes.some(([fields, opts]) => {
        const keysMatch = Object.keys(spec).every((k) => fields[k] === spec[k]);
        return keysMatch && (!unique || Boolean(opts?.unique));
      });
    };

    expect(hasIndex(models.User, { name: 1 })).toBe(true);
    expect(hasIndex(models.UserSkill, { userId: 1, skillId: 1 }, true)).toBe(true);
    expect(hasIndex(models.UserTopic, { userId: 1, topicId: 1 }, true)).toBe(true);
    expect(hasIndex(models.UserDomain, { userId: 1, domainId: 1 }, true)).toBe(true);
    expect(hasIndex(models.Like, { postId: 1, authorId: 1 }, true)).toBe(true);
    expect(hasIndex(models.Follow, { followerId: 1, followingId: 1 }, true)).toBe(true);
    expect(hasIndex(models.CollaborationRequest, { senderId: 1, receiverId: 1 }, true)).toBe(true);
    expect(hasIndex(models.CollaborationRequest, { pairKey: 1 }, true)).toBe(true);
    expect(hasIndex(models.Conversation, { user1Id: 1, user2Id: 1 }, true)).toBe(true);
    expect(hasIndex(models.CollaborationRoomMember, { roomId: 1, userId: 1 }, true)).toBe(true);

    const ttlIndex = models.RefreshToken.schema
      .indexes()
      .find(([fields, opts]) => fields.expiresAt === 1 && opts?.expireAfterSeconds === 0);
    expect(ttlIndex).toBeDefined();
  });
});
