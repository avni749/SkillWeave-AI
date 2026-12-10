import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '.env') });

import connectDB, { buildTestMongoUri, disconnectDB } from './src/config/db.js';
import models from './src/models/index.js';

// Direct tests to isolated test database
const baseUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
const testUri = buildTestMongoUri(baseUri);
process.env.MONGODB_URI = testUri;
process.env.DATABASE_URL = testUri;

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE MONGODB INTEGRATION TEST (ALL 27 MODELS) ---');
  const conn = await connectDB();
  if (!conn.name || !conn.name.endsWith('_test')) {
    throw new Error(`Refusing to run integration test against non-test database: ${conn.name}`);
  }

  const ts = Date.now();
  const user1 = await models.User.create({
    name: 'Mongo Test User 1',
    email: `mongotest_1_${ts}@example.com`,
    password: 'hashedpassword123',
  });
  const user2 = await models.User.create({
    name: 'Mongo Test User 2',
    email: `mongotest_2_${ts}@example.com`,
    password: 'hashedpassword456',
  });

  const u1Id = String(user1._id);
  const u2Id = String(user2._id);

  try {
    // 1. User password select:false verification
    const userWithoutPass = await models.User.findById(u1Id).lean();
    if (userWithoutPass.password !== undefined) {
      throw new Error('Password field should not be returned by default!');
    }
    const userWithPass = await models.User.findById(u1Id).select('+password').lean();
    if (userWithPass.password !== 'hashedpassword123') {
      throw new Error('Password field should be selectable with +password!');
    }

    // 2. Profile
    const profile1 = await models.Profile.create({
      userId: u1Id,
      bio: 'Fullstack developer testing MongoDB',
      targetRole: 'Senior Full Stack Engineer',
      profilePicture: 'https://example.com/avatar1.png',
    });

    // 3. Skill & UserSkill
    const skill1 = await models.Skill.findOneAndUpdate(
      { name: `MongoDB_${ts}` },
      { $setOnInsert: { name: `MongoDB_${ts}` } },
      { upsert: true, returnDocument: 'after' }
    );
    await models.UserSkill.create({ userId: u1Id, skillId: String(skill1._id), level: 'Expert' });

    // 4. Topic & UserTopic & Domain & UserDomain
    const topic1 = await models.Topic.create({ name: `WebDev_${ts}` });
    await models.UserTopic.create({ userId: u1Id, topicId: String(topic1._id) });
    const domain1 = await models.Domain.create({ name: `Fintech_${ts}` });
    await models.UserDomain.create({ userId: u1Id, domainId: String(domain1._id) });

    // 5. Post, Comment, Like
    const post1 = await models.Post.create({
      content: 'Migrating directly to Mongoose!',
      authorId: u1Id,
    });
    const comment1 = await models.Comment.create({
      content: 'Nice!',
      postId: String(post1._id),
      authorId: u2Id,
    });
    await models.Comment.create({
      content: 'Reply!',
      postId: String(post1._id),
      authorId: u1Id,
      parentCommentId: String(comment1._id),
    });
    await models.Like.create({ postId: String(post1._id), authorId: u2Id });

    // 6. Follow
    await models.Follow.create({ followerId: u1Id, followingId: u2Id });

    // 7. ProfileAnalysis
    await models.ProfileAnalysis.create({
      userId: u1Id,
      targetRole: 'Backend Architect',
      inputSnapshot: { skills: ['Node.js'] },
      analysisResult: { profileSummary: 'Strong backend skills' },
    });

    // 8. CollaborationPreference & CollaborationRequest
    await models.CollaborationPreference.create({
      userId: u1Id,
      lookingForSkills: ['React'],
      preferredTechs: ['Node.js', 'MongoDB'],
    });
    const request = await models.CollaborationRequest.create({
      senderId: u1Id,
      receiverId: u2Id,
      status: 'ACCEPTED',
    });
    const wsId = String(request._id);

    // 9. Task, Issue, IssueComment, MindMapNode, WorkspaceRepository
    await models.Task.create({
      workspaceId: wsId,
      title: 'Verify MongoDB Indexes',
      status: 'IN_PROGRESS',
      assigneeId: u2Id,
      creatorId: u1Id,
    });
    const issue = await models.Issue.create({
      workspaceId: wsId,
      title: 'Latency check',
      description: 'Verify query performance',
      creatorId: u1Id,
    });
    await models.IssueComment.create({
      issueId: String(issue._id),
      userId: u2Id,
      content: 'Checked!',
    });
    const rootNode = await models.MindMapNode.create({
      workspaceId: wsId,
      title: 'Root',
      type: 'ROOT',
      createdBy: u1Id,
    });
    await models.MindMapNode.create({
      workspaceId: wsId,
      parentId: String(rootNode._id),
      title: 'MongoDB',
      type: 'FEATURE',
      createdBy: u1Id,
    });
    await models.WorkspaceRepository.create({
      workspaceId: wsId,
      owner: 'SkillWeave',
      repoName: 'skillweave-ai',
      repoUrl: 'https://github.com/SkillWeave/skillweave-ai',
      addedById: u1Id,
    });

    // 10. Conversation, Message, CollaborationRoom, CollaborationRoomMember, TeamMessage
    const [cu1, cu2] = u1Id < u2Id ? [u1Id, u2Id] : [u2Id, u1Id];
    const conv = await models.Conversation.create({ user1Id: cu1, user2Id: cu2 });
    await models.Message.create({
      conversationId: String(conv._id),
      senderId: u1Id,
      content: 'Hello MongoDB!',
    });
    const room = await models.CollaborationRoom.create({
      name: 'Migration Room',
      creatorId: u1Id,
    });
    await models.CollaborationRoomMember.create({ roomId: String(room._id), userId: u1Id });
    await models.TeamMessage.create({
      roomId: String(room._id),
      senderId: u1Id,
      content: 'Team ready!',
    });

    // 11. Notification & RefreshToken
    await models.Notification.create({
      userId: u2Id,
      type: 'WELCOME',
      title: 'Welcome',
      content: 'Hello!',
    });
    await models.RefreshToken.create({
      token: `rt_${ts}`,
      userId: u1Id,
      expiresAt: new Date(Date.now() + 3600000),
    });

    console.log('Verified all 27 Mongoose models successfully! Profile ID:', String(profile1._id));
  } finally {
    await Promise.all([
      models.User.deleteMany({ _id: { $in: [u1Id, u2Id] } }),
      models.Profile.deleteMany({ userId: { $in: [u1Id, u2Id] } }),
      models.UserSkill.deleteMany({ userId: u1Id }),
      models.UserTopic.deleteMany({ userId: u1Id }),
      models.UserDomain.deleteMany({ userId: u1Id }),
      models.Skill.deleteMany({ name: `MongoDB_${ts}` }),
      models.Topic.deleteMany({ name: `WebDev_${ts}` }),
      models.Domain.deleteMany({ name: `Fintech_${ts}` }),
      models.Post.deleteMany({ authorId: u1Id }),
      models.Comment.deleteMany({ authorId: { $in: [u1Id, u2Id] } }),
      models.Like.deleteMany({ authorId: u2Id }),
      models.Follow.deleteMany({ followerId: u1Id }),
      models.ProfileAnalysis.deleteMany({ userId: u1Id }),
      models.CollaborationPreference.deleteMany({ userId: u1Id }),
      models.CollaborationRequest.deleteMany({ senderId: u1Id }),
      models.Task.deleteMany({ creatorId: u1Id }),
      models.IssueComment.deleteMany({ userId: u2Id }),
      models.Issue.deleteMany({ creatorId: u1Id }),
      models.MindMapNode.deleteMany({ createdBy: u1Id }),
      models.WorkspaceRepository.deleteMany({ addedById: u1Id }),
      models.Message.deleteMany({ senderId: u1Id }),
      models.Conversation.deleteMany({ $or: [{ user1Id: u1Id }, { user2Id: u1Id }] }),
      models.TeamMessage.deleteMany({ senderId: u1Id }),
      models.CollaborationRoomMember.deleteMany({ userId: u1Id }),
      models.CollaborationRoom.deleteMany({ creatorId: u1Id }),
      models.Notification.deleteMany({ userId: u2Id }),
      models.RefreshToken.deleteMany({ userId: u1Id }),
    ]);
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
