import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { disconnectDB } from '../config/db.js';
import { TABLE_SPECS } from './migratePostgresToMongo.js';
import {
  buildPgConnectionConfig,
  connectToExplicitTargetDb,
  deepEqual,
  loadJsonMapFile,
  normalizeAndValidateUserEmailMap,
  normalizeAndValidateUserIdMap,
  parseMigrationCliArgs,
} from './migrationSafety.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const SHARED_TAXONOMY_TABLES = new Set(['Skill', 'Topic', 'Domain']);

const buildUniqueFallbackFilter = (spec, row, resolveId, options = {}) => {
  if (!spec.uniqueFields || spec.uniqueFields.length === 0) return null;
  const doc = spec.transform(row, resolveId, options);
  const filter = {};
  for (const field of spec.uniqueFields) {
    if (doc[field] === undefined) return null;
    filter[field] = doc[field];
  }
  return filter;
};

/**
 * Runs an authoritative read-only count query across all 27 PostgreSQL application tables.
 */
export const getAuthoritativePostgresCounts = async (pgClient) => {
  const counts = [];
  let total = 0;

  await pgClient.query('BEGIN READ ONLY');
  try {
    for (const spec of TABLE_SPECS) {
      const res = await pgClient.query(`SELECT COUNT(*)::int AS count FROM "${spec.pgTable}"`);
      const count = res.rows[0]?.count || 0;
      total += count;
      if (spec.pgTable === 'RefreshToken') {
        const unexpRes = await pgClient.query(
          `SELECT COUNT(*)::int AS count FROM "RefreshToken" WHERE "expiresAt" > NOW()`
        );
        const unexpiredCount = unexpRes.rows[0]?.count ?? count;
        counts.push({
          table: spec.pgTable,
          count,
          unexpiredCount,
          expiredCount: Math.max(0, count - unexpiredCount),
        });
      } else {
        counts.push({ table: spec.pgTable, count });
      }
    }
    await pgClient.query('COMMIT');
  } catch (err) {
    await pgClient.query('ROLLBACK').catch(() => {});
    throw err;
  }

  let prismaMigrationsCount = null;
  try {
    const regRes = await pgClient.query(
      `SELECT to_regclass('"_prisma_migrations"') AS table_name`
    );
    if (regRes.rows[0]?.table_name) {
      const pmRes = await pgClient.query(
        `SELECT COUNT(*)::int AS count FROM "_prisma_migrations"`
      );
      prismaMigrationsCount = pmRes.rows[0]?.count ?? 0;
    }
  } catch {
    prismaMigrationsCount = null;
  }

  return { counts, total, prismaMigrationsCount };
};

/**
 * Verifies record counts (with TTL-aware RefreshToken handling), field values,
 * password hash preservation, timestamps, JSON fields, and foreign key integrity.
 */
export const verifyMigration = async ({
  pgClient,
  sampleLimit = 25,
  stateFile = null,
  userEmailMap = {},
  userIdMap = {},
}) => {
  let idMap = {};
  if (stateFile && fs.existsSync(stateFile)) {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    idMap = parsed.idMap || {};
  }
  const normalizedUserEmailMap = normalizeAndValidateUserEmailMap(userEmailMap);
  const normalizedUserIdMap = normalizeAndValidateUserIdMap(userIdMap);
  if (Object.keys(normalizedUserIdMap).length > 0) {
    idMap.User = { ...(idMap.User || {}), ...normalizedUserIdMap };
  }

  const resolveId = (table, oldId) => {
    if (!oldId) return oldId;
    return idMap?.[table]?.[oldId] || oldId;
  };

  const results = [];
  const now = new Date();

  for (const spec of TABLE_SPECS) {
    const pgCountRes = await pgClient.query(`SELECT COUNT(*)::int AS count FROM "${spec.pgTable}"`);
    const sourceCount = pgCountRes.rows[0]?.count || 0;
    const destinationCount = await spec.model.countDocuments();

    let unexpiredSourceCount = null;
    let expiredSourceCount = null;
    let destinationUnexpiredCount = null;
    let destinationExpiredCount = null;

    if (spec.pgTable === 'RefreshToken') {
      const unexpRes = await pgClient.query(
        `SELECT COUNT(*)::int AS count FROM "RefreshToken" WHERE "expiresAt" > NOW()`
      );
      unexpiredSourceCount = unexpRes.rows[0]?.count ?? 0;
      expiredSourceCount = Math.max(0, sourceCount - unexpiredSourceCount);
      destinationUnexpiredCount = await spec.model.countDocuments({ expiresAt: { $gt: now } });
      destinationExpiredCount = Math.max(0, destinationCount - destinationUnexpiredCount);
    }

    const sampleRows = await pgClient.query(
      `SELECT * FROM "${spec.pgTable}" ORDER BY "id" ASC LIMIT $1`,
      [sampleLimit]
    );

    let matchedSamples = 0;
    let missingSamples = 0;
    let expiredMissingSamples = 0;
    let mismatchedSamples = 0;

    for (const row of sampleRows.rows) {
      const targetId = resolveId(spec.pgTable, row.id);
      let query = spec.model.findById(targetId);
      if (spec.pgTable === 'User') {
        query = query.select('+password');
      }
      let mongoDoc = await query.lean();

      if (!mongoDoc && SHARED_TAXONOMY_TABLES.has(spec.pgTable)) {
        const uniqueFilter = buildUniqueFallbackFilter(spec, row, resolveId, {
          userEmailMap: normalizedUserEmailMap,
        });
        if (uniqueFilter) {
          mongoDoc = await spec.model.findOne(uniqueFilter).lean();
        }
      }

      if (!mongoDoc) {
        if (spec.pgTable === 'RefreshToken' && row.expiresAt && new Date(row.expiresAt) <= now) {
          // Expired tokens are omitted from migration or pruned by MongoDB's TTL index
          expiredMissingSamples++;
        } else {
          missingSamples++;
        }
        continue;
      }

      let mismatch = false;
      if (spec.pgTable === 'User') {
        const expectedEmail = Object.prototype.hasOwnProperty.call(normalizedUserEmailMap, row.id)
          ? normalizedUserEmailMap[row.id]
          : row.email.toLowerCase().trim();
        if (mongoDoc.password !== row.password || mongoDoc.email !== expectedEmail) {
          mismatch = true;
        }
      }
      if (spec.pgTable === 'ProfileAnalysis') {
        if (
          !deepEqual(mongoDoc.inputSnapshot, row.inputSnapshot) ||
          !deepEqual(mongoDoc.analysisResult, row.analysisResult)
        ) {
          mismatch = true;
        }
      }
      if (row.createdAt && mongoDoc.createdAt) {
        if (new Date(row.createdAt).getTime() !== new Date(mongoDoc.createdAt).getTime()) {
          mismatch = true;
        }
      }

      if (mismatch) mismatchedSamples++;
      else matchedSamples++;
    }

    // Check referential integrity on destination collection
    let orphanCount = 0;
    if (spec.fkFields) {
      const fkEntries = Object.entries(spec.fkFields);
      const specByName = new Map(TABLE_SPECS.map((s) => [s.pgTable, s]));
      for (const [fkField, parentTable] of fkEntries) {
        const parentSpec = specByName.get(parentTable);
        if (!parentSpec) continue;
        const distinctFkIds = await spec.model.distinct(fkField, { [fkField]: { $ne: null } });
        if (distinctFkIds.length > 0) {
          const existingParents = await parentSpec.model.countDocuments({
            _id: { $in: distinctFkIds },
          });
          if (existingParents < distinctFkIds.length) {
            orphanCount += distinctFkIds.length - existingParents;
          }
        }
      }
    }

    const countOk =
      spec.pgTable === 'RefreshToken'
        ? destinationUnexpiredCount >= unexpiredSourceCount
        : destinationCount >= sourceCount;

    results.push({
      table: spec.pgTable,
      sourceCount,
      destinationCount,
      unexpiredSourceCount,
      expiredSourceCount,
      destinationUnexpiredCount,
      destinationExpiredCount,
      matchedSamples,
      missingSamples,
      expiredMissingSamples,
      mismatchedSamples,
      orphanCount,
      status:
        countOk && missingSamples === 0 && mismatchedSamples === 0 && orphanCount === 0
          ? 'PASS'
          : 'FAIL',
    });
  }

  return results;
};

const main = async () => {
  const cli = parseMigrationCliArgs(process.argv.slice(2));
  const pgUrl = process.env.POSTGRES_URL || process.env.SOURCE_DATABASE_URL || process.env.DIRECT_URL;
  if (!pgUrl || !pgUrl.startsWith('postgres')) {
    console.error(
      'ERROR: PostgreSQL connection string is missing. Set POSTGRES_URL (or SOURCE_DATABASE_URL) to verify against PostgreSQL.'
    );
    process.exit(1);
  }

  let pgModule;
  try {
    pgModule = await import('pg');
  } catch {
    console.error('ERROR: Install temporary pg driver (`npm install --no-save pg`) to run verification.');
    process.exit(1);
  }

  const { Client } = pgModule.default || pgModule;
  const pgClient = new Client(buildPgConnectionConfig(pgUrl));

  try {
    if (!cli.countOnly) {
      await connectToExplicitTargetDb({
        targetDb: cli.targetDb,
        dryRun: true,
        allowWrites: false,
      });
    }

    await pgClient.connect();

    if (cli.countOnly) {
      const { counts, total, prismaMigrationsCount } = await getAuthoritativePostgresCounts(pgClient);
      console.log('\n=== AUTHORITATIVE POSTGRESQL TABLE COUNTS (READ-ONLY) ===');
      console.table(counts);
      console.log(`Total across ${counts.length} application tables: ${total}`);
      if (prismaMigrationsCount !== null) {
        console.log(`_prisma_migrations count (tracked separately): ${prismaMigrationsCount}`);
      }
      return;
    }

    const defaultStateFile = path.resolve(__dirname, '../../.migration-checkpoint.json');
    const userIdMap = loadJsonMapFile(cli.userMap, 'user-map');
    const userEmailMap = loadJsonMapFile(cli.userEmailMap, 'user-email-map');
    const report = await verifyMigration({
      pgClient,
      sampleLimit: cli.sampleLimit || 25,
      stateFile: cli.stateFile || (fs.existsSync(defaultStateFile) ? defaultStateFile : null),
      userEmailMap,
      userIdMap,
    });
    console.table(report);

    const hasFailures = report.some((r) => r.status !== 'PASS');
    if (hasFailures) process.exitCode = 1;
  } finally {
    await pgClient.end().catch(() => {});
    await disconnectDB().catch(() => {});
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  main().catch((err) => {
    console.error('[Verify] Fatal error:', err.message);
    process.exit(1);
  });
}
