import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import connectDB, { disconnectDB } from '../config/db.js';
import models from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_BATCH_SIZE = 250;

/**
 * Dependency-ordered table specifications matching Prisma PostgreSQL schema -> Mongoose models.
 */
export const TABLE_SPECS = [
  {
    pgTable: 'User',
    model: models.User,
    uniqueFields: ['email'],
    orderBy: '"createdAt" ASC, "id" ASC',
    transform: (row) => ({
      _id: row.id,
      name: row.name,
      email: typeof row.email === 'string' ? row.email.toLowerCase().trim() : row.email,
      password: row.password, // Preserved verbatim; never re-hashed
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'Skill',
    model: models.Skill,
    uniqueFields: ['name'],
    transform: (row) => ({
      _id: row.id,
      name: row.name?.trim(),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Topic',
    model: models.Topic,
    uniqueFields: ['name'],
    transform: (row) => ({
      _id: row.id,
      name: row.name?.trim(),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Domain',
    model: models.Domain,
    uniqueFields: ['name'],
    transform: (row) => ({
      _id: row.id,
      name: row.name?.trim(),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Profile',
    model: models.Profile,
    uniqueFields: ['userId'],
    fkFields: { userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      bio: row.bio ?? null,
      profilePicture: row.profilePicture ?? null,
      location: row.location ?? null,
      education: row.education ?? null,
      experience: row.experience ?? null,
      targetRole: row.targetRole ?? null,
      githubUsername: row.githubUsername ?? null,
      linkedinUrl: row.linkedinUrl ?? null,
      portfolioUrl: row.portfolioUrl ?? null,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'UserSkill',
    model: models.UserSkill,
    uniqueFields: ['userId', 'skillId'],
    fkFields: { userId: 'User', skillId: 'Skill' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      skillId: resolveId('Skill', row.skillId),
      level: row.level ?? null,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'UserTopic',
    model: models.UserTopic,
    uniqueFields: ['userId', 'topicId'],
    fkFields: { userId: 'User', topicId: 'Topic' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      topicId: resolveId('Topic', row.topicId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'UserDomain',
    model: models.UserDomain,
    uniqueFields: ['userId', 'domainId'],
    fkFields: { userId: 'User', domainId: 'Domain' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      domainId: resolveId('Domain', row.domainId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Post',
    model: models.Post,
    fkFields: { authorId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      content: row.content,
      imageUrl: row.imageUrl ?? null,
      authorId: resolveId('User', row.authorId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'Comment',
    model: models.Comment,
    // Parents first so parentCommentId exists before child replies
    orderBy: '"parentCommentId" ASC NULLS FIRST, "createdAt" ASC, "id" ASC',
    fkFields: { postId: 'Post', authorId: 'User', parentCommentId: 'Comment' },
    transform: (row, resolveId) => ({
      _id: row.id,
      content: row.content,
      postId: resolveId('Post', row.postId),
      authorId: resolveId('User', row.authorId),
      parentCommentId: row.parentCommentId ? resolveId('Comment', row.parentCommentId) : null,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'Like',
    model: models.Like,
    uniqueFields: ['postId', 'authorId'],
    fkFields: { postId: 'Post', authorId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      postId: resolveId('Post', row.postId),
      authorId: resolveId('User', row.authorId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Follow',
    model: models.Follow,
    uniqueFields: ['followerId', 'followingId'],
    fkFields: { followerId: 'User', followingId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      followerId: resolveId('User', row.followerId),
      followingId: resolveId('User', row.followingId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'ProfileAnalysis',
    model: models.ProfileAnalysis,
    fkFields: { userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      targetRole: row.targetRole,
      inputSnapshot: row.inputSnapshot,
      analysisResult: row.analysisResult,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'CollaborationPreference',
    model: models.CollaborationPreference,
    uniqueFields: ['userId'],
    fkFields: { userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      lookingForSkills: Array.isArray(row.lookingForSkills) ? row.lookingForSkills : [],
      preferredTechs: Array.isArray(row.preferredTechs) ? row.preferredTechs : [],
      projectInterests: Array.isArray(row.projectInterests) ? row.projectInterests : [],
      collaborationGoals: Array.isArray(row.collaborationGoals) ? row.collaborationGoals : [],
      preferredTeamRoles: Array.isArray(row.preferredTeamRoles) ? row.preferredTeamRoles : [],
      preferredTopics: Array.isArray(row.preferredTopics) ? row.preferredTopics : [],
      preferredDomains: Array.isArray(row.preferredDomains) ? row.preferredDomains : [],
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'CollaborationRequest',
    model: models.CollaborationRequest,
    uniqueFields: ['senderId', 'receiverId'],
    fkFields: { senderId: 'User', receiverId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      senderId: resolveId('User', row.senderId),
      receiverId: resolveId('User', row.receiverId),
      status: row.status || 'PENDING',
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'RefreshToken',
    model: models.RefreshToken,
    uniqueFields: ['token'],
    fkFields: { userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      token: row.token,
      userId: resolveId('User', row.userId),
      revoked: Boolean(row.revoked),
      expiresAt: new Date(row.expiresAt),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Conversation',
    model: models.Conversation,
    uniqueFields: ['user1Id', 'user2Id'],
    fkFields: { user1Id: 'User', user2Id: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      user1Id: resolveId('User', row.user1Id),
      user2Id: resolveId('User', row.user2Id),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'Message',
    model: models.Message,
    fkFields: { conversationId: 'Conversation', senderId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      conversationId: resolveId('Conversation', row.conversationId),
      senderId: resolveId('User', row.senderId),
      content: row.content,
      isRead: Boolean(row.isRead),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'CollaborationRoom',
    model: models.CollaborationRoom,
    fkFields: { creatorId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      name: row.name,
      description: row.description ?? null,
      creatorId: resolveId('User', row.creatorId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'CollaborationRoomMember',
    model: models.CollaborationRoomMember,
    uniqueFields: ['roomId', 'userId'],
    fkFields: { roomId: 'CollaborationRoom', userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      roomId: resolveId('CollaborationRoom', row.roomId),
      userId: resolveId('User', row.userId),
      joinedAt: row.joinedAt ? new Date(row.joinedAt) : new Date(),
    }),
  },
  {
    pgTable: 'TeamMessage',
    model: models.TeamMessage,
    fkFields: { roomId: 'CollaborationRoom', senderId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      roomId: resolveId('CollaborationRoom', row.roomId),
      senderId: resolveId('User', row.senderId),
      content: row.content,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Task',
    model: models.Task,
    fkFields: { workspaceId: 'CollaborationRequest', assigneeId: 'User', creatorId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      workspaceId: row.workspaceId ? resolveId('CollaborationRequest', row.workspaceId) : null,
      roomId: row.roomId ? resolveId('CollaborationRoom', row.roomId) : null,
      title: row.title,
      description: row.description ?? null,
      status: row.status || 'TODO',
      assigneeId: row.assigneeId ? resolveId('User', row.assigneeId) : null,
      creatorId: resolveId('User', row.creatorId),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'Notification',
    model: models.Notification,
    fkFields: { userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      userId: resolveId('User', row.userId),
      type: row.type,
      title: row.title,
      content: row.content,
      isRead: Boolean(row.isRead),
      link: row.link ?? null,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
    }),
  },
  {
    pgTable: 'Issue',
    model: models.Issue,
    fkFields: { workspaceId: 'CollaborationRequest', creatorId: 'User', assigneeId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      workspaceId: resolveId('CollaborationRequest', row.workspaceId),
      title: row.title,
      description: row.description,
      status: row.status || 'OPEN',
      priority: row.priority || 'MEDIUM',
      creatorId: resolveId('User', row.creatorId),
      assigneeId: row.assigneeId ? resolveId('User', row.assigneeId) : null,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'IssueComment',
    model: models.IssueComment,
    fkFields: { issueId: 'Issue', userId: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      issueId: resolveId('Issue', row.issueId),
      userId: resolveId('User', row.userId),
      content: row.content,
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'WorkspaceRepository',
    model: models.WorkspaceRepository,
    uniqueFields: ['workspaceId'],
    fkFields: { workspaceId: 'CollaborationRequest', addedById: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      workspaceId: resolveId('CollaborationRequest', row.workspaceId),
      owner: row.owner,
      repoName: row.repoName,
      repoUrl: row.repoUrl,
      addedById: resolveId('User', row.addedById),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
  {
    pgTable: 'MindMapNode',
    model: models.MindMapNode,
    orderBy: '"parentId" ASC NULLS FIRST, "createdAt" ASC, "id" ASC',
    fkFields: { workspaceId: 'CollaborationRequest', parentId: 'MindMapNode', createdBy: 'User' },
    transform: (row, resolveId) => ({
      _id: row.id,
      workspaceId: resolveId('CollaborationRequest', row.workspaceId),
      parentId: row.parentId ? resolveId('MindMapNode', row.parentId) : null,
      title: row.title,
      type: row.type || 'NOTE',
      createdBy: resolveId('User', row.createdBy),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
    }),
  },
];

const loadState = (stateFile) => {
  if (!stateFile || !fs.existsSync(stateFile)) {
    return { completedTables: {}, idMap: {} };
  }
  return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
};

const saveState = (stateFile, state) => {
  if (!stateFile) return;
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
};

const buildUniqueFilter = (spec, doc) => {
  if (!spec.uniqueFields || spec.uniqueFields.length === 0) return null;
  const filter = {};
  for (const field of spec.uniqueFields) {
    if (doc[field] === undefined) return null;
    filter[field] = doc[field];
  }
  return filter;
};

/**
 * Runs an idempotent, batch-based PostgreSQL-to-MongoDB migration.
 */
export const runMigration = async ({
  pgClient,
  batchSize = DEFAULT_BATCH_SIZE,
  stateFile = null,
  resume = false,
  logger = console,
}) => {
  const state = resume ? loadState(stateFile) : { completedTables: {}, idMap: {} };

  const resolveId = (table, oldId) => {
    if (!oldId) return oldId;
    return state.idMap?.[table]?.[oldId] || oldId;
  };

  const setMappedId = (table, oldId, newId) => {
    if (!state.idMap[table]) state.idMap[table] = {};
    state.idMap[table][oldId] = String(newId);
  };

  const report = [];

  for (const spec of TABLE_SPECS) {
    const startOffset = resume && state.completedTables[spec.pgTable]?.offset
      ? state.completedTables[spec.pgTable].offset
      : 0;

    if (resume && state.completedTables[spec.pgTable]?.done) {
      logger.log(`[Migrate] Skipping already-completed table ${spec.pgTable}`);
      report.push({
        table: spec.pgTable,
        sourceCount: state.completedTables[spec.pgTable].sourceCount || 0,
        inserted: 0,
        skippedDuplicates: 0,
        failed: 0,
        resumed: true,
      });
      continue;
    }

    const countRes = await pgClient.query(`SELECT COUNT(*)::int AS count FROM "${spec.pgTable}"`);
    const sourceCount = countRes.rows[0]?.count || 0;

    let offset = startOffset;
    let inserted = 0;
    let skippedDuplicates = 0;
    let failed = 0;
    const errors = [];

    logger.log(`[Migrate] ${spec.pgTable}: ${sourceCount} source rows (starting offset ${offset})`);

    while (offset < sourceCount) {
      const orderClause = spec.orderBy || '"id" ASC';
      const batchRes = await pgClient.query(
        `SELECT * FROM "${spec.pgTable}" ORDER BY ${orderClause} LIMIT $1 OFFSET $2`,
        [batchSize, offset]
      );

      if (batchRes.rows.length === 0) break;

      const docs = [];
      for (const row of batchRes.rows) {
        try {
          const doc = spec.transform(row, resolveId);
          setMappedId(spec.pgTable, row.id, doc._id);
          docs.push({ rowId: row.id, doc });
        } catch (err) {
          failed++;
          errors.push({ rowId: row.id, error: err.message });
        }
      }

      if (docs.length > 0) {
        const bulkOps = docs.map(({ doc }) => ({
          updateOne: {
            filter: { _id: doc._id },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }));

        try {
          const res = await spec.model.bulkWrite(bulkOps, { ordered: false });
          inserted += res.upsertedCount || 0;
          skippedDuplicates += docs.length - (res.upsertedCount || 0);
        } catch (bulkErr) {
          // Handle unique index collisions (e.g., existing Skill/Topic/Domain/User with different _id)
          for (const { rowId, doc } of docs) {
            try {
              const uniqueFilter = buildUniqueFilter(spec, doc);
              const existing =
                (await spec.model.findById(doc._id).select('_id').lean()) ||
                (uniqueFilter ? await spec.model.findOne(uniqueFilter).select('_id').lean() : null);

              if (existing) {
                setMappedId(spec.pgTable, rowId, existing._id);
                skippedDuplicates++;
              } else {
                await spec.model.create(doc);
                inserted++;
              }
            } catch (rowErr) {
              if (rowErr.code === 11000) {
                const uniqueFilter = buildUniqueFilter(spec, doc);
                const existing = uniqueFilter
                  ? await spec.model.findOne(uniqueFilter).select('_id').lean()
                  : null;
                if (existing) {
                  setMappedId(spec.pgTable, rowId, existing._id);
                }
                skippedDuplicates++;
              } else {
                failed++;
                errors.push({ rowId, error: rowErr.message });
              }
            }
          }
          if (!bulkErr.writeErrors) {
            logger.warn(`[Migrate] Batch warning on ${spec.pgTable}: ${bulkErr.message}`);
          }
        }
      }

      offset += batchRes.rows.length;
      state.completedTables[spec.pgTable] = { offset, done: false, sourceCount };
      saveState(stateFile, state);
      logger.log(`[Migrate] ${spec.pgTable}: processed ${Math.min(offset, sourceCount)}/${sourceCount}`);
    }

    state.completedTables[spec.pgTable] = { offset: sourceCount, done: true, sourceCount };
    saveState(stateFile, state);

    report.push({
      table: spec.pgTable,
      sourceCount,
      inserted,
      skippedDuplicates,
      failed,
      errors,
    });
  }

  return { report, idMap: state.idMap };
};

const parseCliArgs = (argv) => {
  const args = {};
  for (const arg of argv) {
    if (arg === '--resume') args.resume = true;
    else if (arg.startsWith('--batch-size=')) args.batchSize = parseInt(arg.split('=')[1], 10);
    else if (arg.startsWith('--state-file=')) args.stateFile = arg.split('=')[1];
  }
  return args;
};

const main = async () => {
  const cli = parseCliArgs(process.argv.slice(2));
  const pgUrl = process.env.POSTGRES_URL || process.env.SOURCE_DATABASE_URL || process.env.DIRECT_URL;

  if (!pgUrl || !pgUrl.startsWith('postgres')) {
    console.error(
      'ERROR: PostgreSQL connection string is missing. Set POSTGRES_URL (or SOURCE_DATABASE_URL) to a valid postgresql:// URI.'
    );
    process.exit(1);
  }

  let pgModule;
  try {
    pgModule = await import('pg');
  } catch {
    console.error(
      'ERROR: The "pg" package is required only for running this one-off migration script. Install it temporarily with `npm install --no-save pg`.'
    );
    process.exit(1);
  }

  const { Client } = pgModule.default || pgModule;
  const pgClient = new Client({ connectionString: pgUrl });

  try {
    await pgClient.connect();
    console.log('[Postgres] Connected successfully (read-only migration source).');

    await connectDB();

    const stateFile =
      cli.stateFile || path.resolve(__dirname, '../../.migration-checkpoint.json');

    const { report } = await runMigration({
      pgClient,
      batchSize: cli.batchSize || DEFAULT_BATCH_SIZE,
      stateFile,
      resume: Boolean(cli.resume),
    });

    console.log('\n=== MIGRATION SUMMARY ===');
    console.table(
      report.map((r) => ({
        Table: r.table,
        Source: r.sourceCount,
        Inserted: r.inserted,
        DuplicatesSkipped: r.skippedDuplicates,
        Failed: r.failed,
      }))
    );
  } finally {
    await pgClient.end().catch(() => {});
    await disconnectDB().catch(() => {});
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  main().catch((err) => {
    console.error('[Migrate] Fatal error:', err.message);
    process.exit(1);
  });
}
