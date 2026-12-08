import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import connectDB, { disconnectDB } from '../config/db.js';
import { TABLE_SPECS } from './migratePostgresToMongo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const buildUniqueFallbackFilter = (spec, row, resolveId) => {
  if (!spec.uniqueFields || spec.uniqueFields.length === 0) return null;
  const doc = spec.transform(row, resolveId);
  const filter = {};
  for (const field of spec.uniqueFields) {
    if (doc[field] === undefined) return null;
    filter[field] = doc[field];
  }
  return filter;
};

/**
 * Verifies record counts, field values, password hash preservation, timestamps, JSON fields,
 * and foreign key integrity between source PostgreSQL tables and destination MongoDB collections.
 */
export const verifyMigration = async ({ pgClient, sampleLimit = 25, stateFile = null }) => {
  let idMap = {};
  if (stateFile && fs.existsSync(stateFile)) {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    idMap = parsed.idMap || {};
  }

  const resolveId = (table, oldId) => {
    if (!oldId) return oldId;
    return idMap?.[table]?.[oldId] || oldId;
  };

  const results = [];

  for (const spec of TABLE_SPECS) {
    const pgCountRes = await pgClient.query(`SELECT COUNT(*)::int AS count FROM "${spec.pgTable}"`);
    const sourceCount = pgCountRes.rows[0]?.count || 0;
    const destinationCount = await spec.model.countDocuments();

    const sampleRows = await pgClient.query(
      `SELECT * FROM "${spec.pgTable}" ORDER BY "id" ASC LIMIT $1`,
      [sampleLimit]
    );

    let matchedSamples = 0;
    let missingSamples = 0;
    let mismatchedSamples = 0;

    for (const row of sampleRows.rows) {
      const targetId = resolveId(spec.pgTable, row.id);
      let query = spec.model.findById(targetId);
      if (spec.pgTable === 'User') {
        query = query.select('+password');
      }
      let mongoDoc = await query.lean();

      if (!mongoDoc) {
        const uniqueFilter = buildUniqueFallbackFilter(spec, row, resolveId);
        if (uniqueFilter) {
          let fallbackQuery = spec.model.findOne(uniqueFilter);
          if (spec.pgTable === 'User') {
            fallbackQuery = fallbackQuery.select('+password');
          }
          mongoDoc = await fallbackQuery.lean();
        }
      }

      if (!mongoDoc) {
        missingSamples++;
        continue;
      }

      let mismatch = false;
      if (spec.pgTable === 'User') {
        if (mongoDoc.password !== row.password || mongoDoc.email !== row.email.toLowerCase().trim()) {
          mismatch = true;
        }
      }
      if (spec.pgTable === 'ProfileAnalysis') {
        if (
          JSON.stringify(mongoDoc.inputSnapshot) !== JSON.stringify(row.inputSnapshot) ||
          JSON.stringify(mongoDoc.analysisResult) !== JSON.stringify(row.analysisResult)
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

    results.push({
      table: spec.pgTable,
      sourceCount,
      destinationCount,
      matchedSamples,
      missingSamples,
      mismatchedSamples,
      orphanCount,
      status:
        destinationCount >= sourceCount &&
        missingSamples === 0 &&
        mismatchedSamples === 0 &&
        orphanCount === 0
          ? 'PASS'
          : 'FAIL',
    });
  }

  return results;
};

const parseCliArgs = (argv) => {
  const args = {};
  for (const arg of argv) {
    if (arg.startsWith('--state-file=')) args.stateFile = arg.split('=')[1];
  }
  return args;
};

const main = async () => {
  const cli = parseCliArgs(process.argv.slice(2));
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
  const pgClient = new Client({ connectionString: pgUrl });

  try {
    await pgClient.connect();
    await connectDB();

    const defaultStateFile = path.resolve(__dirname, '../../.migration-checkpoint.json');
    const report = await verifyMigration({
      pgClient,
      stateFile: cli.stateFile || (fs.existsSync(defaultStateFile) ? defaultStateFile : null),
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
