import dotenv from 'dotenv';
import connectDB, { disconnectDB } from './src/config/db.js';
import User from './src/models/User.js';

dotenv.config();

async function testDb() {
  try {
    await connectDB();
    const users = await User.find().lean();
    console.log('Users count:', users.length);
  } catch (e) {
    console.error('DB Error:', e);
  } finally {
    await disconnectDB();
  }
}

testDb();
