import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { disconnectDB } from '../config/db.js';
import { TABLE_SPECS } from './migratePostgresToMongo.js';
import { buildCollaborationPairKey } from '../models/CollaborationRequest.js';
import {
  buildPgConnectionConfig,
  buildUniqueKeyString,
  connectToExplicitTargetDb,
  diffFieldNames,
  loadJsonMapFile,
  normalizeAndValidateUserEmailMap,
  parseMigrationCliArgs,
} from './migrationSafety.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const SHARED_TAXONOMY_TABLES = new Set(['Skill', 'Topic', 'Domain']);

/**
 * Pure read-only conflict inspection comparing PostgreSQL source rows and MongoDB
 * destination documents across all 27 tables without mutating either database.
 */
export const inspectMigrationConflicts = async ({
  pgClient,
  sampleIdsLimit = 10,
  userEmailMap = {},
  userIdMap = {},
} = {}) => {
  const normalizedEmailMap = normalizeAndValidateUserEmailMap(userEmailMap);
  const tables = [];

  await pgClient.query('BEGIN READ ONLY');
  let pgDataByTable;
  try {
    pgDataByTable = new Map();
    for (const spec of TABLE_SPECS) {
      const res = await pgClient.query(`SELECT * FROM "${spec.pgTable}" ORDER BY "id" ASC`);
      pgDataByTable.set(spec.pgTable, res.rows);
    }
    await pgClient.query('COMMIT');
  } catch (err) {
    await pgClient.query('ROLLBACK').catch(() => {});
    throw err;
  }

  // Track explicit approved User ID remaps or shared taxonomy (Skill/Topic/Domain) remaps;
  // matching email addresses alone NEVER create an automatic User identity mapping.
  const remappedIds = new Map();
  if (Object.keys(userIdMap).length > 0) {
    remappedIds.set(
      'User',
      new Map(Object.entries(userIdMap).map(([k, v]) => [k, String(v)]))
    );
  }
  const resolveId = (table, oldId) => {
    if (!oldId) return oldId;
    return remappedIds.get(table)?.get(oldId) || oldId;
  };
  const recordRemap = (table, oldId, targetId) => {
    if (!remappedIds.has(table)) remappedIds.set(table, new Map());
    remappedIds.get(table).set(oldId, String(targetId));
  };

  for (const spec of TABLE_SPECS) {
    const pgRows = pgDataByTable.get(spec.pgTable) || [];
    let mongoQuery = spec.model.find({});
    if (spec.pgTable === 'User') {
      mongoQuery = mongoQuery.select('+password');
    }
    const mongoDocs = await mongoQuery.lean();

    const mongoById = new Map(mongoDocs.map((d) => [String(d._id), d]));
    const mongoByUnique = new Map();
    if (spec.uniqueFields?.length) {
      for (const d of mongoDocs) {
        const uk = buildUniqueKeyString(spec.uniqueFields, d);
        if (uk) mongoByUnique.set(uk, d);
        if (spec.pgTable === 'CollaborationRequest' && d.senderId && d.receiverId) {
          const canonicalUk = `pairKey=${buildCollaborationPairKey(d.senderId, d.receiverId)}`;
          if (!mongoByUnique.has(canonicalUk)) {
            mongoByUnique.set(canonicalUk, d);
          }
        }
      }
    }

    const matchedMongoIds = new Set();
    const seenPgUniqueKeys = new Map();
    const pgDuplicateUniqueKeys = [];
    const sameIdConflicts = [];
    const uniqueKeyCollisions = [];
    const sourceOnlyIds = [];
    let sameIdIdentical = 0;

    for (const row of pgRows) {
      const pgDoc = spec.transform(row, resolveId, { userEmailMap: normalizedEmailMap });
      const pgId = String(pgDoc._id);
      const uk = buildUniqueKeyString(spec.uniqueFields, pgDoc);

      if (uk) {
        if (seenPgUniqueKeys.has(uk)) {
          pgDuplicateUniqueKeys.push({
            uniqueKey: uk,
            firstPgId: seenPgUniqueKeys.get(uk),
            duplicatePgId: pgId,
          });
        } else {
          seenPgUniqueKeys.set(uk, pgId);
        }
      }

      const mongoBySameId = mongoById.get(pgId);
      if (mongoBySameId) {
        matchedMongoIds.add(pgId);
        const differingFields = diffFieldNames(pgDoc, mongoBySameId);
        if (differingFields.length === 0) {
          sameIdIdentical++;
        } else {
          sameIdConflicts.push({
            id: pgId,
            differingFields,
          });
        }
        continue;
      }

      const mongoByUk = uk ? mongoByUnique.get(uk) : null;
      if (mongoByUk) {
        const targetId = String(mongoByUk._id);
        const isAllowedAutoRemap = SHARED_TAXONOMY_TABLES.has(spec.pgTable);
        if (isAllowedAutoRemap) {
          recordRemap(spec.pgTable, row.id, targetId);
        }
        matchedMongoIds.add(targetId);
        uniqueKeyCollisions.push({
          pgId,
          mongoId: targetId,
          uniqueKey: uk,
          resolutionStatus:
            spec.pgTable === 'User'
              ? 'UNRESOLVED_SEPARATE_OR_COLLIDING_USER'
              : isAllowedAutoRemap
              ? 'SHARED_TAXONOMY_REMAP'
              : 'EXISTING_UNIQUE_RECORD_PRESERVED',
          differingFields: diffFieldNames(pgDoc, mongoByUk),
        });
        continue;
      }

      sourceOnlyIds.push(pgId);
    }

    const destinationOnlyIds = [];
    for (const d of mongoDocs) {
      const id = String(d._id);
      if (!matchedMongoIds.has(id)) {
        destinationOnlyIds.push(id);
      }
    }

    tables.push({
      table: spec.pgTable,
      sourceCount: pgRows.length,
      destinationCount: mongoDocs.length,
      sameIdIdentical,
      sameIdConflicting: sameIdConflicts.length,
      sameIdConflicts: sameIdConflicts.slice(0, sampleIdsLimit),
      uniqueKeyCollisionsCount: uniqueKeyCollisions.length,
      uniqueKeyCollisions: uniqueKeyCollisions.slice(0, sampleIdsLimit),
      pgDuplicateUniqueKeysCount: pgDuplicateUniqueKeys.length,
      pgDuplicateUniqueKeys: pgDuplicateUniqueKeys.slice(0, sampleIdsLimit),
      sourceOnlyCount: sourceOnlyIds.length,
      sourceOnlySampleIds: sourceOnlyIds.slice(0, sampleIdsLimit),
      destinationOnlyCount: destinationOnlyIds.length,
      destinationOnlySampleIds: destinationOnlyIds.slice(0, sampleIdsLimit),
    });
  }

  return {
    tables,
    summary: {
      totalSourceRows: tables.reduce((s, t) => s + t.sourceCount, 0),
      totalDestinationDocs: tables.reduce((s, t) => s + t.destinationCount, 0),
      totalSameIdIdentical: tables.reduce((s, t) => s + t.sameIdIdentical, 0),
      totalSameIdConflicting: tables.reduce((s, t) => s + t.sameIdConflicting, 0),
      totalUniqueKeyCollisions: tables.reduce((s, t) => s + t.uniqueKeyCollisionsCount, 0),
      totalPgDuplicateUniqueKeys: tables.reduce((s, t) => s + t.pgDuplicateUniqueKeysCount, 0),
      totalSourceOnly: tables.reduce((s, t) => s + t.sourceOnlyCount, 0),
      totalDestinationOnly: tables.reduce((s, t) => s + t.destinationOnlyCount, 0),
    },
  };
};

const main = async () => {
  const cli = parseMigrationCliArgs(process.argv.slice(2));
  const pgUrl = process.env.POSTGRES_URL || process.env.SOURCE_DATABASE_URL || process.env.DIRECT_URL;
  if (!pgUrl || !pgUrl.startsWith('postgres')) {
    console.error(
      'ERROR: PostgreSQL connection string is missing. Set POSTGRES_URL (or SOURCE_DATABASE_URL) to inspect conflicts.'
    );
    process.exit(1);
  }

  let pgModule;
  try {
    pgModule = await import('pg');
  } catch {
    console.error('ERROR: Install temporary pg driver (`npm install --no-save pg`) to inspect conflicts.');
    process.exit(1);
  }

  const { Client } = pgModule.default || pgModule;
  const pgClient = new Client(buildPgConnectionConfig(pgUrl));

  try {
    await connectToExplicitTargetDb({
      targetDb: cli.targetDb,
      dryRun: true,
      allowWrites: false,
    });

    await pgClient.connect();
    console.log('[Postgres] Connected in read-only mode for conflict inspection.');

    const userEmailMap = loadJsonMapFile(cli.userEmailMap, 'user-email-map');
    const userIdMap = loadJsonMapFile(cli.userMap, 'user-map');
    const result = await inspectMigrationConflicts({ pgClient, userEmailMap, userIdMap });

    console.log('\n=== READ-ONLY MIGRATION CONFLICT SUMMARY ===');
    console.table(
      result.tables.map((t) => ({
        Table: t.table,
        PG: t.sourceCount,
        Mongo: t.destinationCount,
        SameIdOK: t.sameIdIdentical,
        SameIdConflict: t.sameIdConflicting,
        UniqueCollision: t.uniqueKeyCollisionsCount,
        PgDupKey: t.pgDuplicateUniqueKeysCount,
        PGOnly: t.sourceOnlyCount,
        MongoOnly: t.destinationOnlyCount,
      }))
    );
    console.log('Totals:', JSON.stringify(result.summary, null, 2));

    const flagged = result.tables.filter(
      (t) =>
        t.sameIdConflicting > 0 ||
        t.uniqueKeyCollisionsCount > 0 ||
        t.pgDuplicateUniqueKeysCount > 0 ||
        t.destinationOnlyCount > 0
    );
    if (flagged.length > 0) {
      console.log('\nDetailed findings:', JSON.stringify(flagged, null, 2));
    }
  } finally {
    await pgClient.end().catch(() => {});
    await disconnectDB().catch(() => {});
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  main().catch((err) => {
    console.error('[ConflictInspect] Fatal error:', err.message);
    process.exit(1);
  });
}
