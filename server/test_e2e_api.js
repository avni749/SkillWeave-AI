import dotenv from 'dotenv';
import path from 'path';
import http from 'http';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import request from 'supertest';
import app from './src/app.js';
import { buildTestMongoUri, connectDB, disconnectDB } from './src/config/db.js';
import { initSocket } from './src/socket.js';
import models from './src/models/index.js';

// Direct tests to isolated test database
const baseUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
const testUri = buildTestMongoUri(baseUri);
process.env.MONGODB_URI = testUri;
process.env.DATABASE_URL = testUri;

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

async function runE2E() {
  console.log('--- STARTING FULL END-TO-END HTTP + SOCKET.IO TEST WITH MONGODB ATLAS ---');
  const conn = await connectDB();
  if (!conn.name || !conn.name.endsWith('_test')) {
    throw new Error(`Refusing to run E2E test against non-test database: ${conn.name}`);
  }

  const ts = Date.now();
  const user1Input = { name: 'E2E Alice', email: `e2e_alice_${ts}@example.com`, password: 'Password123!' };
  const user2Input = { name: 'E2E Bob', email: `e2e_bob_${ts}@example.com`, password: 'Password123!' };

  let user1Id = null;
  let user2Id = null;
  let topicDoc = null;
  let domainDoc = null;
  let httpServer = null;

  try {
    // 1. Health
    console.log('1. Health check...');
    const healthRes = await request(app).get('/api/health');
    assert(healthRes.status === 200 && healthRes.body.success, 'Health check failed');

    // 2. Register & Login two users
    console.log('2. Registering & logging in two users...');
    const reg1 = await request(app).post('/api/auth/register').send(user1Input);
    const reg2 = await request(app).post('/api/auth/register').send(user2Input);
    assert(reg1.status === 201 && reg2.status === 201, 'Registration failed');

    const login1 = await request(app).post('/api/auth/login').send({ email: user1Input.email, password: user1Input.password });
    const login2 = await request(app).post('/api/auth/login').send({ email: user2Input.email, password: user2Input.password });
    assert(login1.status === 200 && login1.body.accessToken && !login1.body.user.password, 'Login 1 failed');
    assert(login2.status === 200 && login2.body.accessToken && !login2.body.user.password, 'Login 2 failed');

    let token1 = login1.body.accessToken;
    const token2 = login2.body.accessToken;
    const cookies1 = login1.headers['set-cookie'];
    user1Id = login1.body.user.id;
    user2Id = login2.body.user.id;

    // 3. Auth /me & Refresh Token Rotation
    console.log('3. Refresh token rotation & /api/auth/me...');
    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token1}`);
    assert(meRes.status === 200 && meRes.body.user.email === user1Input.email, '/api/auth/me failed');

    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies1);
    assert(refreshRes.status === 200 && refreshRes.body.accessToken, '/api/auth/refresh failed');
    token1 = refreshRes.body.accessToken;
    const newCookies1 = refreshRes.headers['set-cookie'];

    // 4. User Profiles & Search
    console.log('4. Profiles create/update/search...');
    const prof1 = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        targetRole: 'Full Stack Developer',
        bio: 'MongoDB & React builder',
        skills: [
          { name: `NodeJS_${ts}`, level: 'Advanced' },
          { name: `MongoDB_${ts}`, level: 'Beginner' },
        ],
      });
    assert(prof1.status === 201, 'Create profile 1 failed');

    // Updating unrelated field (bio) without skills must preserve skill levels
    const bioUpdateRes = await request(app)
      .put('/api/profiles/me')
      .set('Authorization', `Bearer ${token1}`)
      .send({ bio: 'Updated MongoDB & React builder' });
    assert(
      bioUpdateRes.status === 200 &&
        bioUpdateRes.body.profile?.user?.userSkills?.find((s) => s.skill?.name === `NodeJS_${ts}`)?.level === 'Advanced' &&
        bioUpdateRes.body.profile?.user?.userSkills?.find((s) => s.skill?.name === `MongoDB_${ts}`)?.level === 'Beginner',
      'Profile skill levels were not preserved on unrelated update'
    );

    const meHydratedRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token1}`);
    assert(
      meHydratedRes.status === 200 &&
        meHydratedRes.body.user?.profile?.targetRole === 'Full Stack Developer' &&
        meHydratedRes.body.user?.userSkills?.length === 2,
      '/api/auth/me profile/skills hydration failed'
    );

    const prof2 = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        targetRole: 'Frontend Engineer',
        bio: 'UI specialist',
        skills: [{ name: `ReactJS_${ts}`, level: 'Expert' }],
      });
    assert(prof2.status === 201, 'Create profile 2 failed');

    const searchProf = await request(app).get(`/api/profiles/search?skills=ReactJS_${ts}`);
    assert(searchProf.status === 200 && searchProf.body.profiles.length === 1, 'Profile search by skill failed');

    // 5. Posts, Likes, Comments, Replies, Follow, Feed
    console.log('5. Social (posts, likes, comments, replies, follow, feed)...');
    const postRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token1}`)
      .send({ content: `Hello SkillWeave MongoDB ${ts}` });
    assert(postRes.status === 201, 'Create post failed');
    const postId = postRes.body.post.id;

    const likeRes = await request(app).post(`/api/posts/${postId}/like`).set('Authorization', `Bearer ${token2}`);
    assert(likeRes.status === 200 && likeRes.body.likeCount === 1, 'Like post failed');

    const postDetailRes = await request(app).get(`/api/posts/${postId}`).set('Authorization', `Bearer ${token2}`);
    assert(postDetailRes.status === 200 && postDetailRes.body.isLiked === true, 'Post isLiked check failed');

    const commentRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'Great post!' });
    assert(commentRes.status === 201, 'Create comment failed');

    const replyRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ content: 'Thanks!', parentCommentId: commentRes.body.comment.id });
    assert(replyRes.status === 201, 'Create reply failed');

    const getCommentsRes = await request(app).get(`/api/posts/${postId}/comments`);
    assert(
      getCommentsRes.status === 200 &&
        getCommentsRes.body.comments.length === 1 &&
        getCommentsRes.body.comments[0].replies.length === 1,
      'Nested comment replies failed'
    );

    const followRes = await request(app).post(`/api/users/${user1Id}/follow`).set('Authorization', `Bearer ${token2}`);
    assert(followRes.status === 200, 'Follow failed');

    const feedRes = await request(app).get('/api/feed').set('Authorization', `Bearer ${token2}`);
    assert(
      feedRes.status === 200 &&
        feedRes.body.posts.some((p) => p.id === postId && p.isLiked === true),
      'Feed or batched isLiked failed'
    );

    const postsListRes = await request(app).get('/api/posts').set('Authorization', `Bearer ${token2}`);
    assert(
      postsListRes.status === 200 &&
        postsListRes.body.posts.find((p) => p.id === postId)?.isLiked === true,
      '/api/posts batched isLiked failed'
    );

    // 6. Matching, Preferences, Collaboration Workspace, Tasks, Issues, MindMap
    console.log('6. Matching, preferences, workspace tasks/issues/mindmap, and collaboration rooms...');
    topicDoc = await models.Topic.create({ name: `AI_${ts}` });
    domainDoc = await models.Domain.create({ name: `EdTech_${ts}` });

    const prefRes = await request(app)
      .put('/api/matching/preferences')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        lookingForSkills: [`ReactJS_${ts}`],
        preferredTechs: ['MongoDB'],
        topics: [topicDoc.name],
        domains: [domainDoc.name],
      });
    assert(prefRes.status === 200, 'Update preferences failed');

    // Partial update (simulating EditProfile.jsx saving only topics/domains) must preserve lookingForSkills/preferredTechs
    const partialPrefRes = await request(app)
      .put('/api/matching/preferences')
      .set('Authorization', `Bearer ${token1}`)
      .send({ topics: [topicDoc.name] });
    assert(
      partialPrefRes.status === 200 &&
        partialPrefRes.body.data.lookingForSkills?.includes(`ReactJS_${ts}`) &&
        partialPrefRes.body.data.preferredTechs?.includes('MongoDB'),
      'Partial preferences update overwrote omitted fields'
    );

    const recRes = await request(app)
      .get('/api/matching/recommendations?technology=MongoDB')
      .set('Authorization', `Bearer ${token1}`);
    assert(recRes.status === 200 && Array.isArray(recRes.body.data), 'Recommendations failed');

    const reqCollab = await request(app)
      .post(`/api/matching/requests/${user2Id}`)
      .set('Authorization', `Bearer ${token1}`);
    assert(reqCollab.status === 201, 'Send collaboration request failed');
    const workspaceId = reqCollab.body.data.id;

    // Reverse direction duplicate request must be rejected cleanly
    const reverseCollab = await request(app)
      .post(`/api/matching/requests/${user1Id}`)
      .set('Authorization', `Bearer ${token2}`);
    assert(reverseCollab.status === 400, 'Reverse duplicate collaboration request was not rejected');

    const acceptCollab = await request(app)
      .put(`/api/matching/requests/${workspaceId}/accept`)
      .set('Authorization', `Bearer ${token2}`);
    assert(acceptCollab.status === 200 && acceptCollab.body.data.status === 'ACCEPTED', 'Accept request failed');

    const taskRes = await request(app)
      .post(`/api/matching/workspace/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'Migrate DB', assigneeId: user2Id });
    assert(taskRes.status === 201, 'Create workspace task failed');

    const issueRes = await request(app)
      .post(`/api/matching/workspace/${workspaceId}/issues`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'Check indexes', description: 'Verify unique indexes', priority: 'HIGH', assigneeId: user2Id });
    assert(issueRes.status === 201, 'Create workspace issue failed');

    const issueUpdateRes = await request(app)
      .put(`/api/matching/issues/${issueRes.body.data.id}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ status: 'IN_PROGRESS' });
    assert(issueUpdateRes.status === 200 && issueUpdateRes.body.data.status === 'IN_PROGRESS', 'Update issue to IN_PROGRESS failed');

    const mindMapRes = await request(app)
      .get(`/api/matching/workspace/${workspaceId}/mindmap`)
      .set('Authorization', `Bearer ${token1}`);
    assert(mindMapRes.status === 200 && mindMapRes.body.data.length === 1 && mindMapRes.body.data[0].type === 'ROOT', 'Get mind map root failed');

    const childNodeRes = await request(app)
      .post(`/api/matching/workspace/${workspaceId}/mindmap`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ parentId: mindMapRes.body.data[0].id, title: 'Mongoose Layer', type: 'FEATURE' });
    assert(childNodeRes.status === 201, 'Create mind map child failed');

    // Collaboration Room
    const roomRes = await request(app)
      .post('/api/collaborations')
      .set('Authorization', `Bearer ${token1}`)
      .send({ name: `Room_${ts}`, description: 'Team room', memberIds: [user2Id] });
    assert(roomRes.status === 201 && roomRes.body.members.length === 2, 'Create collaboration room failed');
    const roomId = roomRes.body.id;

    const roomTaskRes = await request(app)
      .post(`/api/collaborations/${roomId}/tasks`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ title: 'Room task', assigneeId: user2Id });
    assert(roomTaskRes.status === 201, 'Create room task failed');

    // 7. Notifications
    console.log('7. Notifications...');
    const notifsRes = await request(app).get('/api/notifications').set('Authorization', `Bearer ${token2}`);
    assert(notifsRes.status === 200 && notifsRes.body.length >= 1, 'Get notifications failed');

    const unreadRes = await request(app).get('/api/notifications/unread-count').set('Authorization', `Bearer ${token2}`);
    assert(unreadRes.status === 200 && unreadRes.body.count >= 1, 'Unread count failed');

    const markAllRes = await request(app).put('/api/notifications/read-all').set('Authorization', `Bearer ${token2}`);
    assert(markAllRes.status === 200, 'Mark all notifications read failed');

    // 8. Chat & Live Socket.IO
    console.log('8. Chat HTTP + Live Socket.IO...');
    const convRes = await request(app)
      .get(`/api/chat/conversations/${user2Id}`)
      .set('Authorization', `Bearer ${token1}`);
    assert(convRes.status === 200 && convRes.body.conversationId, 'Get/create conversation failed');
    const conversationId = convRes.body.conversationId;

    httpServer = http.createServer(app);
    initSocket(httpServer);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();

    const socketClientPath = path.resolve(__dirname, '../client/node_modules/socket.io-client/build/esm/index.js');
    const { io: ioClient } = await import(pathToFileURL(socketClientPath).href);

    const s1 = ioClient(`http://127.0.0.1:${port}`, { auth: { token: token1 }, transports: ['websocket'] });
    const s2 = ioClient(`http://127.0.0.1:${port}`, { auth: { token: token2 }, transports: ['websocket'] });

    await Promise.all([
      new Promise((resolve, reject) => {
        s1.once('connect', resolve);
        s1.once('connect_error', reject);
      }),
      new Promise((resolve, reject) => {
        s2.once('connect', resolve);
        s2.once('connect_error', reject);
      }),
    ]);

    // Verify invalid Socket.IO JWT is rejected cleanly
    const sBad = ioClient(`http://127.0.0.1:${port}`, { auth: { token: 'invalid.jwt.token' }, transports: ['websocket'] });
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Invalid socket did not error')), 4000);
      sBad.once('connect', () => {
        clearTimeout(timer);
        reject(new Error('Invalid socket token was unexpectedly accepted'));
      });
      sBad.once('connect_error', () => {
        clearTimeout(timer);
        sBad.close();
        resolve();
      });
    });

    s1.emit('join_conversation', conversationId);
    s2.emit('join_conversation', conversationId);
    await new Promise((r) => setTimeout(r, 250));

    const typingPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket typing timeout')), 4000);
      s2.once('typing', (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
    s1.emit('typing', conversationId);
    const typingPayload = await typingPromise;
    assert(typingPayload.conversationId === conversationId && typingPayload.userId === user1Id, 'Socket typing payload mismatch');

    const receivedMsgPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket receive_message timeout')), 5000);
      s2.once('receive_message', (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
    });

    s1.emit('send_message', { conversationId, content: 'Live Socket.IO ping!' });
    const receivedMsg = await receivedMsgPromise;
    assert(receivedMsg.content === 'Live Socket.IO ping!' && receivedMsg.sender?.name === 'E2E Alice', 'Socket.IO message mismatch');

    const readReceiptPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket messages_read timeout')), 4000);
      s1.once('messages_read', (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
    s2.emit('mark_read', conversationId);
    const readPayload = await readReceiptPromise;
    assert(readPayload.conversationId === conversationId && readPayload.readBy === user2Id, 'Socket read receipt mismatch');

    s1.disconnect();
    s2.disconnect();

    const msgsRes = await request(app)
      .get(`/api/chat/messages/${conversationId}`)
      .set('Authorization', `Bearer ${token2}`);
    assert(msgsRes.status === 200 && msgsRes.body.messages.length === 1, 'Chat messages persistence failed');

    // 9. Dashboard stats & Logout
    console.log('9. Dashboard stats & Logout...');
    const dashRes = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${token2}`);
    assert(dashRes.status === 200 && dashRes.body.openTasks >= 1, 'Dashboard stats failed');

    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', newCookies1 || cookies1);
    assert(logoutRes.status === 200, 'Logout failed');

    console.log('\n=== FULL E2E HTTP + SOCKET.IO SUITE PASSED 100%! ===');
  } catch (err) {
    console.error('E2E Test Failed:', err);
    process.exitCode = 1;
  } finally {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    const ids = [user1Id, user2Id].filter(Boolean);
    if (ids.length > 0) {
      await Promise.all([
        models.Message.deleteMany({ senderId: { $in: ids } }),
        models.Conversation.deleteMany({ $or: [{ user1Id: { $in: ids } }, { user2Id: { $in: ids } }] }),
        models.TeamMessage.deleteMany({ senderId: { $in: ids } }),
        models.CollaborationRoomMember.deleteMany({ userId: { $in: ids } }),
        models.CollaborationRoom.deleteMany({ creatorId: { $in: ids } }),
        models.MindMapNode.deleteMany({ createdBy: { $in: ids } }),
        models.Issue.deleteMany({ creatorId: { $in: ids } }),
        models.Task.deleteMany({ creatorId: { $in: ids } }),
        models.CollaborationRequest.deleteMany({ senderId: { $in: ids } }),
        models.CollaborationPreference.deleteMany({ userId: { $in: ids } }),
        models.Notification.deleteMany({ userId: { $in: ids } }),
        models.Comment.deleteMany({ authorId: { $in: ids } }),
        models.Like.deleteMany({ authorId: { $in: ids } }),
        models.Post.deleteMany({ authorId: { $in: ids } }),
        models.Follow.deleteMany({ $or: [{ followerId: { $in: ids } }, { followingId: { $in: ids } }] }),
        models.UserSkill.deleteMany({ userId: { $in: ids } }),
        models.UserTopic.deleteMany({ userId: { $in: ids } }),
        models.UserDomain.deleteMany({ userId: { $in: ids } }),
        models.Profile.deleteMany({ userId: { $in: ids } }),
        models.RefreshToken.deleteMany({ userId: { $in: ids } }),
        models.User.deleteMany({ _id: { $in: ids } }),
        models.Skill.deleteMany({ name: { $in: [`NodeJS_${ts}`, `MongoDB_${ts}`, `ReactJS_${ts}`] } }),
        topicDoc ? models.Topic.deleteOne({ _id: topicDoc._id }) : Promise.resolve(),
        domainDoc ? models.Domain.deleteOne({ _id: domainDoc._id }) : Promise.resolve(),
      ]);
    }
    await disconnectDB();
  }
}

runE2E();
