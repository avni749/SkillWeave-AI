import mongoose from 'mongoose';
import dns from 'dns';
import '../models/index.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on runtimes where setDefaultResultOrder is unsupported
}

let connectionPromise = null;
let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected');
  });
};

export const resolveMongoUri = () => {
  const candidates = [process.env.MONGODB_URI, process.env.DATABASE_URL].filter(Boolean);
  const mongoCandidate = candidates.find((uri) => uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://'));

  if (mongoCandidate) {
    return mongoCandidate;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI must be configured with a valid mongodb:// or mongodb+srv:// connection string');
  }

  return 'mongodb://127.0.0.1:27017/skillweave';
};

export const buildTestMongoUri = (baseUri) => {
  if (!baseUri) return 'mongodb://127.0.0.1:27017/skillweave_test';
  try {
    const parsed = new URL(baseUri);
    const dbName = parsed.pathname.replace(/^\/+/, '');
    if (!dbName) {
      parsed.pathname = '/skillweave_test';
    } else if (!dbName.endsWith('_test')) {
      parsed.pathname = `/${dbName}_test`;
    }
    return parsed.toString();
  } catch {
    return baseUri.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
  }
};

const shouldAttemptSrvDnsFallback = (targetUri, error) => {
  if (!targetUri || !targetUri.startsWith('mongodb+srv://')) {
    return false;
  }

  const msg = error?.message || '';
  const isSrvDnsError =
    msg.includes('querySrv') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('ESERVFAIL') ||
    msg.includes('ETIMEOUT');
  if (!isSrvDnsError) {
    return false;
  }

  if (process.env.MONGO_DNS_FALLBACK === 'false') {
    return false;
  }
  if (process.env.MONGO_DNS_FALLBACK === 'true') {
    return true;
  }

  // Enable automatically in development/test (needed on Windows networks that refuse SRV),
  // while avoiding silent process-wide DNS mutation in production unless explicitly enabled.
  return process.env.NODE_ENV !== 'production';
};

export const connectDB = async (uriOverride = null, extraOptions = {}) => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  registerConnectionListeners();
  const targetUri = uriOverride || resolveMongoUri();

  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    family: 4,
    ...extraOptions,
  };

  connectionPromise = (async () => {
    try {
      await mongoose.connect(targetUri, connectOptions);
      console.log(`[MongoDB] Connected successfully to ${mongoose.connection.host}/${mongoose.connection.name}`);
      return mongoose.connection;
    } catch (error) {
      if (shouldAttemptSrvDnsFallback(targetUri, error)) {
        const previousServers = dns.getServers();
        try {
          console.log('[MongoDB] Resolving Atlas SRV record via public DNS fallback...');
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          await mongoose.connect(targetUri, connectOptions);
          console.log(`[MongoDB] Connected successfully to ${mongoose.connection.host}/${mongoose.connection.name}`);
          return mongoose.connection;
        } catch (retryError) {
          try {
            dns.setServers(previousServers);
          } catch {
            // Ignore restoration failure
          }
          console.error('[MongoDB] Connection error after DNS fallback:', retryError.message);
          throw retryError;
        }
      }
      console.error('[MongoDB] Connection error:', error.message);
      throw error;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export default connectDB;
