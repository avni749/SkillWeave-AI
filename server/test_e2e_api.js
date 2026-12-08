import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// Direct tests to isolated test database
const baseUri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (baseUri) {
  const testUri = baseUri.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
  process.env.MONGODB_URI = testUri;
  process.env.DATABASE_URL = testUri;
}

import request from 'supertest';
import app from './src/app.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import User from './src/models/User.js';
import Profile from './src/models/Profile.js';
import Post from './src/models/Post.js';
import RefreshToken from './src/models/RefreshToken.js';

async function runE2E() {
  console.log('--- STARTING END-TO-END HTTP API TEST WITH MONGODB ---');
  await connectDB();

  const timestamp = Date.now();
  const testUser = {
    name: 'E2E Tester',
    email: `e2e_${timestamp}@example.com`,
    password: 'Password123!',
  };

  let createdUserId = null;

  try {
    // 1. Health check
    console.log('1. Testing GET /api/health...');
    const healthRes = await request(app).get('/api/health');
    if (healthRes.status !== 200 || !healthRes.body.success) {
      throw new Error(`Health check failed: ${JSON.stringify(healthRes.body)}`);
    }

    // 2. Register
    console.log('2. Testing POST /api/auth/register...');
    const regRes = await request(app).post('/api/auth/register').send(testUser);
    if (regRes.status !== 201 || !regRes.body.success) {
      throw new Error(`Registration failed: ${JSON.stringify(regRes.body)}`);
    }

    // 3. Login
    console.log('3. Testing POST /api/auth/login...');
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: testUser.password });
    if (loginRes.status !== 200 || !loginRes.body.accessToken || loginRes.body.user?.password) {
      throw new Error(`Login failed or leaked password: ${JSON.stringify(loginRes.body)}`);
    }
    const accessToken = loginRes.body.accessToken;
    const cookies = loginRes.headers['set-cookie'];

    // 4. GET /api/auth/me
    console.log('4. Testing GET /api/auth/me with Bearer token...');
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    if (meRes.status !== 200 || meRes.body.user?.email !== testUser.email) {
      throw new Error(`GET /api/auth/me failed: ${JSON.stringify(meRes.body)}`);
    }
    createdUserId = meRes.body.user.id;

    // 5. Refresh token rotation
    console.log('5. Testing POST /api/auth/refresh...');
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', cookies);
    if (refreshRes.status !== 200 || !refreshRes.body.accessToken) {
      throw new Error(`Refresh failed: ${JSON.stringify(refreshRes.body)}`);
    }
    const newAccessToken = refreshRes.body.accessToken;
    const newCookies = refreshRes.headers['set-cookie'];

    // 6. Verify new access token works with /api/auth/me
    console.log('6. Verifying refreshed access token works...');
    const meAfterRefresh = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${newAccessToken}`);
    if (meAfterRefresh.status !== 200) {
      throw new Error(`Refreshed access token verification failed: ${JSON.stringify(meAfterRefresh.body)}`);
    }

    // 7. Profile API
    console.log('7. Testing Profile endpoints...');
    const createProfileRes = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .send({
        targetRole: 'Full Stack Developer',
        bio: 'Migrated smoothly to MongoDB',
        githubUsername: 'skillweave_tester',
      });
    if (createProfileRes.status !== 201) {
      throw new Error(`Create profile failed: ${JSON.stringify(createProfileRes.body)}`);
    }

    const getProfileRes = await request(app)
      .get('/api/profiles/me')
      .set('Authorization', `Bearer ${newAccessToken}`);
    if (getProfileRes.status !== 200 || getProfileRes.body.profile?.targetRole !== 'Full Stack Developer') {
      throw new Error(`GET /api/profiles/me failed: ${JSON.stringify(getProfileRes.body)}`);
    }

    // 8. Feed / Posts API
    console.log('8. Testing Posts & Feed API...');
    const createPostRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .send({
        content: 'Excited about the full MongoDB migration for SkillWeave AI!',
      });
    if (createPostRes.status !== 201) {
      throw new Error(`Create post failed: ${JSON.stringify(createPostRes.body)}`);
    }

    const getPostsRes = await request(app).get('/api/posts');
    if (getPostsRes.status !== 200 || !Array.isArray(getPostsRes.body.posts)) {
      throw new Error(`Get posts failed: ${JSON.stringify(getPostsRes.body)}`);
    }

    // 9. Logout
    console.log('9. Testing POST /api/auth/logout...');
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', newCookies || cookies);
    if (logoutRes.status !== 200) {
      throw new Error(`Logout failed: ${JSON.stringify(logoutRes.body)}`);
    }

    console.log('\n=== ALL END-TO-END HTTP API TESTS PASSED 100%! ===');
  } catch (err) {
    console.error('E2E Test Failed:', err);
    process.exitCode = 1;
  } finally {
    if (createdUserId) {
      await Promise.all([
        Post.deleteMany({ authorId: createdUserId }),
        Profile.deleteMany({ userId: createdUserId }),
        RefreshToken.deleteMany({ userId: createdUserId }),
        User.deleteMany({ _id: createdUserId }),
      ]);
    }
    await disconnectDB();
  }
}

runE2E();
