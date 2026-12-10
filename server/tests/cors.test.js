import { jest } from '@jest/globals';
import request from 'supertest';

const makeQuery = (result) => {
  const q = {
    select: jest.fn(() => q),
    lean: jest.fn(async () => result),
  };
  return q;
};

const mockUserModel = {
  findOne: jest.fn(),
  create: jest.fn(),
};

jest.unstable_mockModule('../src/models/User.js', () => ({
  default: mockUserModel,
}));

const { default: app } = await import('../src/app.js');
const { socketCorsOptions } = await import('../src/config/cors.js');

describe('Production CORS Configuration', () => {
  const originalClientUrl = process.env.CLIENT_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    if (originalClientUrl === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = originalClientUrl;
    }
  });

  afterAll(() => {
    if (originalClientUrl === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = originalClientUrl;
    }
  });

  it('handles OPTIONS preflight for the production Vercel origin on /api/auth/register', async () => {
    const prodOrigin = 'https://skillweave-ai-five.vercel.app';

    const res = await request(app)
      .options('/api/auth/register')
      .set('Origin', prodOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(prodOrigin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-methods']).toBe('GET,POST,PUT,PATCH,DELETE,OPTIONS');
    expect(res.headers['access-control-allow-headers']).toBe('Content-Type,Authorization');
  });

  it('accepts local development origins http://localhost:5173 and http://localhost:5174', async () => {
    for (const localOrigin of ['http://localhost:5173', 'http://localhost:5174']) {
      const res = await request(app)
        .options('/api/auth/register')
        .set('Origin', localOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

      expect(res.status).toBe(204);
      expect(res.headers['access-control-allow-origin']).toBe(localOrigin);
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    }
  });

  it('normalizes whitespace and trailing slashes on CLIENT_URL before comparing origins', async () => {
    process.env.CLIENT_URL = '  https://preview.skillweave.vercel.app/  ';

    const res = await request(app)
      .options('/api/auth/register')
      .set('Origin', 'https://preview.skillweave.vercel.app')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://preview.skillweave.vercel.app');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('rejects unknown origins and does not treat CLIENT_URL=* as a wildcard', async () => {
    process.env.CLIENT_URL = '*';
    const unknownOrigin = 'https://evil-site.example.com';

    const res = await request(app)
      .options('/api/auth/register')
      .set('Origin', unknownOrigin)
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      message: 'Not allowed by CORS',
    });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows credentialed POST /api/auth/register requests from the production Vercel origin', async () => {
    const prodOrigin = 'https://skillweave-ai-five.vercel.app';
    mockUserModel.findOne.mockReturnValueOnce(makeQuery(null));
    mockUserModel.create.mockResolvedValueOnce({
      _id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });

    const res = await request(app)
      .post('/api/auth/register')
      .set('Origin', prodOrigin)
      .set('Content-Type', 'application/json')
      .send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'password123',
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      success: true,
      message: 'User registered successfully',
    });
    expect(res.headers['access-control-allow-origin']).toBe(prodOrigin);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(mockUserModel.create).toHaveBeenCalledTimes(1);
  });

  it('applies identical comma-separated and normalized origin rules to Socket.IO CORS', async () => {
    process.env.CLIENT_URL = ' https://app1.vercel.app/ , https://app2.vercel.app ';

    const checkOrigin = (origin) =>
      new Promise((resolve) => {
        socketCorsOptions.origin(origin, (err, allowed) => resolve({ err, allowed }));
      });

    expect(await checkOrigin('https://app1.vercel.app')).toEqual({ err: null, allowed: true });
    expect(await checkOrigin('https://app2.vercel.app')).toEqual({ err: null, allowed: true });
    expect(await checkOrigin('https://skillweave-ai-five.vercel.app')).toEqual({ err: null, allowed: true });

    const rejected = await checkOrigin('https://evil.example.com');
    expect(rejected.err).toBeInstanceOf(Error);
    expect(rejected.err.statusCode).toBe(403);
  });
});
