import fs from 'fs';
import path from 'path';
import { connectDB } from '../config/db.js';

const SYSTEM_DBS = new Set(['admin', 'local', 'config']);
export const ALLOWED_ISOLATED_TEST_DBS = new Set([
  'skillweave_test',
  'skillweave_rehearsal',
]);

export const parseMigrationCliArgs = (argv = []) => {
  const args = {
    targetDb: null,
    dryRun: false,
    confirmProduction: false,
    resume: false,
    batchSize: undefined,
    stateFile: null,
    userMap: null,
    userEmailMap: null,
    includeExpiredTokens: false,
    countOnly: false,
    sampleLimit: undefined,
  };

  for (const arg of argv) {
    if (arg.startsWith('--target-db=')) {
      args.targetDb = arg.slice('--target-db='.length).trim();
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--confirm-production') {
      args.confirmProduction = true;
    } else if (arg === '--resume') {
      args.resume = true;
    } else if (arg.startsWith('--batch-size=')) {
      const parsed = parseInt(arg.slice('--batch-size='.length), 10);
      if (!Number.isNaN(parsed) && parsed > 0) args.batchSize = parsed;
    } else if (arg.startsWith('--state-file=')) {
      args.stateFile = arg.slice('--state-file='.length).trim();
    } else if (arg.startsWith('--user-map=')) {
      args.userMap = arg.slice('--user-map='.length).trim();
    } else if (arg.startsWith('--user-email-map=')) {
      args.userEmailMap = arg.slice('--user-email-map='.length).trim();
    } else if (arg === '--include-expired-tokens') {
      args.includeExpiredTokens = true;
    } else if (arg === '--count-only') {
      args.countOnly = true;
    } else if (arg.startsWith('--sample-limit=')) {
      const parsed = parseInt(arg.slice('--sample-limit='.length), 10);
      if (!Number.isNaN(parsed) && parsed > 0) args.sampleLimit = parsed;
    }
  }

  return args;
};

export const isProductionDatabaseName = (dbName) => {
  if (!dbName || typeof dbName !== 'string') return true;
  return !ALLOWED_ISOLATED_TEST_DBS.has(dbName.trim());
};

export const rewriteMongoUriDatabase = (baseUri, targetDb) => {
  if (!baseUri || (!baseUri.startsWith('mongodb://') && !baseUri.startsWith('mongodb+srv://'))) {
    throw new Error('MONGODB_URI must be configured with a valid mongodb:// or mongodb+srv:// URI.');
  }
  const parsed = new URL(baseUri);
  parsed.pathname = `/${targetDb}`;
  return parsed.toString();
};

/**
 * Resolves an explicit target database URI without silently falling back to `skillweave`
 * or `skillweave_test`, and blocks unconfirmed writes to production databases.
 */
export const resolveExplicitTargetMongoUri = ({
  targetDb,
  baseUri,
  dryRun = false,
  confirmProduction = false,
  allowWrites = true,
} = {}) => {
  if (!targetDb || typeof targetDb !== 'string' || !targetDb.trim()) {
    throw new Error(
      'Missing required --target-db=<name> flag. Specify an explicit database (e.g., --target-db=skillweave_rehearsal). Silent fallback to skillweave or skillweave_test is disabled.'
    );
  }

  const normalizedDb = targetDb.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(normalizedDb) || SYSTEM_DBS.has(normalizedDb.toLowerCase())) {
    throw new Error(`Invalid target database name: "${normalizedDb}"`);
  }

  const isProduction = isProductionDatabaseName(normalizedDb);
  if (allowWrites && !dryRun && isProduction && !confirmProduction) {
    throw new Error(
      `Refusing to write to production database "${normalizedDb}" without explicit --confirm-production confirmation. Use --dry-run or --target-db=skillweave_rehearsal for rehearsal.`
    );
  }

  const targetUri = rewriteMongoUriDatabase(baseUri, normalizedDb);
  return {
    targetDb: normalizedDb,
    targetUri,
    isProduction,
    dryRun: Boolean(dryRun),
  };
};

export const connectToExplicitTargetDb = async ({
  targetDb,
  baseUri = process.env.MONGODB_URI || process.env.DATABASE_URL,
  dryRun = false,
  confirmProduction = false,
  allowWrites = true,
  logger = console,
} = {}) => {
  const resolved = resolveExplicitTargetMongoUri({
    targetDb,
    baseUri,
    dryRun,
    confirmProduction,
    allowWrites,
  });

  const readOnlyMode = resolved.dryRun || !allowWrites;
  logger.log(
    `[Safety] Target MongoDB database: "${resolved.targetDb}" | mode=${readOnlyMode ? 'READ-ONLY' : 'WRITE'} | production=${resolved.isProduction}`
  );

  const mongooseOptions = readOnlyMode ? { autoIndex: false, autoCreate: false } : {};
  const conn = await connectDB(resolved.targetUri, mongooseOptions);
  const actualDbName = conn.db?.databaseName || conn.name;
  if (conn.name !== resolved.targetDb || actualDbName !== resolved.targetDb) {
    throw new Error(
      `Connected database mismatch: expected "${resolved.targetDb}", got "${actualDbName}". Aborting.`
    );
  }

  return { conn, ...resolved };
};

export const buildPgConnectionConfig = (pgUrl) => {
  const config = { connectionString: pgUrl };
  if (pgUrl && (pgUrl.includes('neon.tech') || pgUrl.includes('sslmode=require'))) {
    config.ssl = { rejectUnauthorized: true };
  }
  return config;
};

export const deepEqual = (a, b) => {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEqual(item, b[i]));
  }
  const keysA = Object.keys(a).filter((k) => a[k] !== undefined);
  const keysB = Object.keys(b).filter((k) => b[k] !== undefined);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
};

export const normalizeComparableDoc = (doc) => {
  const out = {};
  for (const [key, val] of Object.entries(doc)) {
    if (key === '__v') continue;
    out[key] = val instanceof Date ? val.toISOString() : val;
  }
  return out;
};

export const diffFieldNames = (pgDoc, mongoDoc) => {
  const a = normalizeComparableDoc(pgDoc);
  const b = normalizeComparableDoc(mongoDoc);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const diffs = [];
  for (const k of keys) {
    if (k === '_id' || k === 'id') continue;
    if (!deepEqual(a[k], b[k])) {
      diffs.push(k);
    }
  }
  return diffs.sort();
};

export const buildUniqueKeyString = (uniqueFields, obj) => {
  if (!uniqueFields || uniqueFields.length === 0) return null;
  const parts = [];
  for (const field of uniqueFields) {
    if (obj[field] === undefined || obj[field] === null) return null;
    parts.push(`${field}=${String(obj[field])}`);
  }
  return parts.join('|');
};

export const normalizeAndValidateUserEmailMap = (rawMap = {}) => {
  if (rawMap === null || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
    throw new Error('userEmailMap must be a plain JSON object mapping { "<pgUserId>": "<verifiedEmail>" }.');
  }
  const normalized = {};
  const seenEmails = new Map();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (const [rawUserId, rawEmail] of Object.entries(rawMap)) {
    const userId = String(rawUserId || '').trim();
    if (!userId) {
      throw new Error('userEmailMap contains an empty user ID key.');
    }
    if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
      throw new Error(`Invalid empty email override for userId "${userId}".`);
    }
    const email = rawEmail.toLowerCase().trim();
    if (!emailRegex.test(email)) {
      throw new Error(`Invalid email format in userEmailMap for userId "${userId}": "${email}"`);
    }
    if (seenEmails.has(email) && seenEmails.get(email) !== userId) {
      throw new Error(
        `Duplicate override email "${email}" assigned to both "${seenEmails.get(email)}" and "${userId}".`
      );
    }
    seenEmails.set(email, userId);
    normalized[userId] = email;
  }

  return normalized;
};

export const normalizeAndValidateUserIdMap = (rawMap = {}) => {
  if (rawMap === null || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
    throw new Error('userIdMap must be a plain JSON object mapping { "<pgUserId>": "<mongoUserId>" }.');
  }
  const normalized = {};
  const seenTargets = new Map();

  for (const [rawSourceId, rawTargetId] of Object.entries(rawMap)) {
    const sourceId = String(rawSourceId || '').trim();
    if (!sourceId) {
      throw new Error('userIdMap contains an empty source user ID key.');
    }
    if (typeof rawTargetId !== 'string' || !rawTargetId.trim()) {
      throw new Error(`Invalid empty target user ID for source user "${sourceId}".`);
    }
    const targetId = rawTargetId.trim();
    if (seenTargets.has(targetId) && seenTargets.get(targetId) !== sourceId) {
      throw new Error(
        `Ambiguous userIdMap: multiple source users ("${seenTargets.get(targetId)}" and "${sourceId}") map to the same target user "${targetId}".`
      );
    }
    seenTargets.set(targetId, sourceId);
    normalized[sourceId] = targetId;
  }

  return normalized;
};

export const loadJsonMapFile = (filePath, label = 'map') => {
  if (!filePath) return {};
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Missing ${label} file: ${resolved}`);
  }
  const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${label} file must contain a JSON object: ${resolved}`);
  }
  return parsed;
};
