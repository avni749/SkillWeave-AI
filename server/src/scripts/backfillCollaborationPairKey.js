import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { disconnectDB } from '../config/db.js';
import CollaborationRequest, { buildCollaborationPairKey } from '../models/CollaborationRequest.js';
import { connectToExplicitTargetDb, parseMigrationCliArgs } from './migrationSafety.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Safely and idempotently backfills canonical `pairKey` on existing CollaborationRequest
 * documents and ensures the unique partial index exists without deleting any records.
 */
export const backfillCollaborationPairKeys = async ({
  dryRun = false,
  logger = console,
} = {}) => {
  const docs = await CollaborationRequest.find({})
    .select('_id senderId receiverId pairKey status createdAt')
    .sort({ createdAt: 1, _id: 1 })
    .lean();

  const pairBuckets = new Map();
  for (const doc of docs) {
    const canonical = buildCollaborationPairKey(doc.senderId, doc.receiverId);
    if (!pairBuckets.has(canonical)) {
      pairBuckets.set(canonical, []);
    }
    pairBuckets.get(canonical).push({ ...doc, canonical });
  }

  const duplicatePairs = [];
  const ops = [];

  for (const [canonical, group] of pairBuckets.entries()) {
    if (group.length > 1) {
      duplicatePairs.push({
        pairKey: canonical,
        records: group.map((g) => ({
          id: String(g._id),
          senderId: g.senderId,
          receiverId: g.receiverId,
          status: g.status,
          pairKey: g.pairKey ?? null,
        })),
      });
      // Do not backfill conflicting duplicate pairs automatically; leave for manual resolution
      continue;
    }

    const doc = group[0];
    if (doc.pairKey !== canonical) {
      ops.push({
        updateOne: {
          filter: { _id: doc._id },
          update: { $set: { pairKey: canonical } },
        },
      });
    }
  }

  let updatedCount = 0;
  let indexEnsured = false;

  if (!dryRun && ops.length > 0) {
    const res = await CollaborationRequest.bulkWrite(ops, { ordered: false });
    updatedCount = res.modifiedCount || 0;
  }

  if (!dryRun && duplicatePairs.length === 0) {
    await CollaborationRequest.createIndexes();
    indexEnsured = true;
  }

  const summary = {
    totalScanned: docs.length,
    needingBackfill: ops.length,
    updatedCount,
    duplicatePairsCount: duplicatePairs.length,
    duplicatePairs,
    indexEnsured,
    dryRun,
  };

  logger.log('[Backfill CollaborationRequest.pairKey]', JSON.stringify(summary, null, 2));
  return summary;
};

const main = async () => {
  const cli = parseMigrationCliArgs(process.argv.slice(2));
  try {
    await connectToExplicitTargetDb({
      targetDb: cli.targetDb,
      dryRun: cli.dryRun,
      confirmProduction: cli.confirmProduction,
      allowWrites: true,
    });
    const summary = await backfillCollaborationPairKeys({ dryRun: cli.dryRun });
    if (summary.duplicatePairsCount > 0) {
      console.error(
        'WARNING: Duplicate user pairs detected. Resolve them manually before creating the unique pairKey index.'
      );
      process.exitCode = 1;
    }
  } finally {
    await disconnectDB().catch(() => {});
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  main().catch((err) => {
    console.error('[Backfill] Fatal error:', err.message);
    process.exit(1);
  });
}
