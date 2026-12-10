import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { disconnectDB } from '../config/db.js';
import models from '../models/index.js';
import { buildCollaborationPairKey } from '../models/CollaborationRequest.js';
import {
  buildPgConnectionConfig,
  buildUniqueKeyString,
  connectToExplicitTargetDb,
  diffFieldNames,
  loadJsonMapFile,
  normalizeAndValidateUserEmailMap,
  normalizeAndValidateUserIdMap,
  parseMigrationCliArgs,
} from './migrationSafety.js';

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
    transform: (row, resolveId, options = {}) => {
      const overriddenEmail =
        options.userEmailMap && Object.prototype.hasOwnProperty.call(options.userEmailMap, row.id)
          ? options.userEmailMap[row.id]
          : null;
      const email = overriddenEmail
        ? overriddenEmail
        : typeof row.email === 'string'
        ? row.email.toLowerCase().trim()
        : row.email;
      return {
        _id: resolveId ? resolveId('User', row.id) : row.id,
        name: row.name,
        email,
        password: row.password, // Preserved verbatim; never re-hashed
        createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
        updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
      };
    },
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
    selfRefField: 'parentCommentId',
    // Recursive topological ordering guarantees parent replies precede children across any nesting depth
    buildSelectQuery: () => `
      WITH RECURSIVE tree AS (
        SELECT id, 0 AS depth FROM "Comment" WHERE "parentCommentId" IS NULL
        UNION ALL
        SELECT c.id, t.depth + 1 FROM "Comment" c JOIN tree t ON c."parentCommentId" = t.id
      )
      SELECT c.* FROM "Comment" c
      LEFT JOIN tree t ON t.id = c.id
      ORDER BY COALESCE(t.depth, 999999) ASC, c."createdAt" ASC, c."id" ASC
      LIMIT $1 OFFSET $2
    `,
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
    uniqueFields: ['pairKey'],
    fkFields: { senderId: 'User', receiverId: 'User' },
    transform: (row, resolveId) => {
      const senderId = resolveId('User', row.senderId);
      const receiverId = resolveId('User', row.receiverId);
      return {
        _id: row.id,
        senderId,
        receiverId,
        pairKey: buildCollaborationPairKey(senderId, receiverId),
        status: row.status || 'PENDING',
        createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
        updatedAt: row.updatedAt ? new Date(row.updatedAt) : new Date(),
      };
    },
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
    fkFields: {
      workspaceId: 'CollaborationRequest',
      roomId: 'CollaborationRoom',
      assigneeId: 'User',
      creatorId: 'User',
    },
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
    selfRefField: 'parentId',
    buildSelectQuery: () => `
      WITH RECURSIVE tree AS (
        SELECT id, 0 AS depth FROM "MindMapNode" WHERE "parentId" IS NULL
        UNION ALL
        SELECT m.id, t.depth + 1 FROM "MindMapNode" m JOIN tree t ON m."parentId" = t.id
      )
      SELECT m.* FROM "MindMapNode" m
      LEFT JOIN tree t ON t.id = m.id
      ORDER BY COALESCE(t.depth, 999999) ASC, m."createdAt" ASC, m."id" ASC
      LIMIT $1 OFFSET $2
    `,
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

const findExistingByUnique = async (spec, doc) => {
  if (spec.pgTable === 'CollaborationRequest' && doc.senderId && doc.receiverId) {
    return spec.model
      .findOne({
        $or: [
          ...(doc.pairKey ? [{ pairKey: doc.pairKey }] : []),
          { senderId: doc.senderId, receiverId: doc.receiverId },
          { senderId: doc.receiverId, receiverId: doc.senderId },
        ],
      })
      .select('_id')
      .lean();
  }
  const uniqueFilter = buildUniqueFilter(spec, doc);
  return uniqueFilter ? spec.model.findOne(uniqueFilter).select('_id').lean() : null;
};

const OPTIONAL_FK_FIELDS_BY_TABLE = {
  Comment: new Set(['parentCommentId']),
  Task: new Set(['workspaceId', 'roomId', 'assigneeId']),
  Issue: new Set(['assigneeId']),
  MindMapNode: new Set(['parentId']),
};

const isFkRequired = (spec, fkField) => {
  const schemaPath = spec.model?.schema?.path?.(fkField);
  if (schemaPath && typeof schemaPath.isRequired === 'boolean') {
    return schemaPath.isRequired;
  }
  return !OPTIONAL_FK_FIELDS_BY_TABLE[spec.pgTable]?.has(fkField);
};

const getRequiredParentTables = (spec) => {
  if (!spec.fkFields) return [];
  const parents = new Set();
  for (const [fkField, parentTable] of Object.entries(spec.fkFields)) {
    if (parentTable !== spec.pgTable && isFkRequired(spec, fkField)) {
      parents.add(parentTable);
    }
  }
  return [...parents];
};

const buildMigrationSummary = (report) => {
  const totalInserted = report.reduce((s, r) => s + (r.inserted || 0), 0);
  const totalSkippedDuplicates = report.reduce((s, r) => s + (r.skippedDuplicates || 0), 0);
  const totalSkippedExpired = report.reduce((s, r) => s + (r.skippedExpired || 0), 0);
  const totalConflicts = report.reduce((s, r) => s + (r.conflictsCount || 0), 0);
  const totalFailed = report.reduce((s, r) => s + (r.failed || 0), 0);
  const blockedTables = report.filter((r) => r.blockedByParentFailure).map((r) => r.table);
  return {
    totalInserted,
    totalSkippedDuplicates,
    totalSkippedExpired,
    totalConflicts,
    totalFailed,
    blockedTables,
    hasBlockingFailures: totalFailed > 0 || blockedTables.length > 0,
  };
};

/**
 * Runs an idempotent, batch-based PostgreSQL-to-MongoDB migration.
 */
export const runMigration = async ({
  pgClient,
  batchSize = DEFAULT_BATCH_SIZE,
  stateFile = null,
  resume = false,
  dryRun = false,
  userIdMap = {},
  userEmailMap = {},
  haltOnUserCollision = true,
  skipExpiredRefreshTokens = true,
  logger = console,
}) => {
  const state = resume && !dryRun ? loadState(stateFile) : { completedTables: {}, idMap: {} };
  const approvedUserIdMap = normalizeAndValidateUserIdMap(userIdMap);
  const approvedUserEmailMap = normalizeAndValidateUserEmailMap(userEmailMap);
  const runStartedAt = new Date();

  for (const sourceId of Object.keys(approvedUserIdMap)) {
    if (Object.prototype.hasOwnProperty.call(approvedUserEmailMap, sourceId)) {
      throw new Error(
        `Conflicting mappings for source user "${sourceId}": cannot supply both userIdMap and userEmailMap for the same user.`
      );
    }
  }

  const targetMappedUserIds = [...new Set(Object.values(approvedUserIdMap))];
  if (targetMappedUserIds.length > 0) {
    const existingTargets = await models.User.find({ _id: { $in: targetMappedUserIds } })
      .select('_id')
      .lean();
    const existingTargetSet = new Set((existingTargets || []).map((u) => String(u._id)));
    for (const [sourceId, targetId] of Object.entries(approvedUserIdMap)) {
      if (!existingTargetSet.has(targetId)) {
        throw new Error(
          `Invalid userIdMap target "${targetId}" for source user "${sourceId}": target user does not exist in MongoDB.`
        );
      }
    }
  }

  const overrideEntries = Object.entries(approvedUserEmailMap);
  if (overrideEntries.length > 0) {
    const overrideEmails = overrideEntries.map(([, email]) => email);
    const collidingUsers = await models.User.find({ email: { $in: overrideEmails } })
      .select('_id email')
      .lean();
    const ownerByEmail = new Map(
      (collidingUsers || []).map((u) => [String(u.email).toLowerCase(), String(u._id)])
    );
    for (const [sourceId, email] of overrideEntries) {
      const existingOwner = ownerByEmail.get(email);
      if (existingOwner && existingOwner !== sourceId) {
        throw new Error(
          `Invalid userEmailMap override "${email}" for source user "${sourceId}": email already belongs to MongoDB user "${existingOwner}".`
        );
      }
    }
  }

  if (Object.keys(approvedUserIdMap).length > 0) {
    state.idMap.User = { ...(state.idMap.User || {}), ...approvedUserIdMap };
  }

  const resolveId = (table, oldId) => {
    if (!oldId) return oldId;
    return state.idMap?.[table]?.[oldId] || oldId;
  };

  const setMappedId = (table, oldId, newId) => {
    if (!state.idMap[table]) state.idMap[table] = {};
    state.idMap[table][oldId] = String(newId);
  };

  const specByName = new Map(TABLE_SPECS.map((s) => [s.pgTable, s]));
  const report = [];
  const tablesWithUnresolvedFailures = new Set();

  for (const spec of TABLE_SPECS) {
    const priorTableState = resume && !dryRun ? state.completedTables[spec.pgTable] : null;
    const startOffset =
      priorTableState && typeof priorTableState.offset === 'number' ? priorTableState.offset : 0;

    if (priorTableState?.done && (priorTableState.failed || 0) === 0) {
      logger.log(`[Migrate] Skipping already-completed table ${spec.pgTable}`);
      report.push({
        table: spec.pgTable,
        sourceCount: priorTableState.sourceCount || 0,
        inserted: 0,
        skippedDuplicates: 0,
        skippedExpired: 0,
        conflictsCount: 0,
        conflicts: [],
        failed: 0,
        resumed: true,
        dryRun: false,
      });
      continue;
    }

    const countRes = await pgClient.query(`SELECT COUNT(*)::int AS count FROM "${spec.pgTable}"`);
    const sourceCount = countRes.rows[0]?.count || 0;

    const blockingParents = getRequiredParentTables(spec).filter((parentTable) =>
      tablesWithUnresolvedFailures.has(parentTable)
    );
    if (blockingParents.length > 0 && sourceCount > 0) {
      const blockMsg = `Blocked migration for ${spec.pgTable}: required parent table(s) have unresolved failures (${blockingParents.join(', ')})`;
      logger.warn(`[Migrate] ${blockMsg}`);
      tablesWithUnresolvedFailures.add(spec.pgTable);
      if (!dryRun) {
        state.completedTables[spec.pgTable] = {
          offset: startOffset,
          done: false,
          sourceCount,
          failed: sourceCount,
          blockedByParentFailure: true,
        };
        saveState(stateFile, state);
      }
      report.push({
        table: spec.pgTable,
        sourceCount,
        inserted: 0,
        skippedDuplicates: 0,
        skippedExpired: 0,
        conflictsCount: 0,
        conflicts: [],
        failed: sourceCount,
        blockedByParentFailure: true,
        dryRun,
        errors: [{ rowId: '*', error: blockMsg }],
      });
      continue;
    }

    let offset = startOffset;
    let safeCheckpointOffset = startOffset;
    let checkpointLocked = false;
    let inserted = 0;
    let skippedDuplicates = 0;
    let skippedExpired = 0;
    let failed = 0;
    const errors = [];
    const conflicts = [];

    logger.log(
      `[Migrate${dryRun ? ' DRY-RUN' : ''}] ${spec.pgTable}: ${sourceCount} source rows (starting offset ${offset})`
    );

    while (offset < sourceCount) {
      const orderClause = spec.orderBy || '"id" ASC';
      const selectSql =
        typeof spec.buildSelectQuery === 'function'
          ? spec.buildSelectQuery()
          : `SELECT * FROM "${spec.pgTable}" ORDER BY ${orderClause} LIMIT $1 OFFSET $2`;
      const batchRes = await pgClient.query(selectSql, [batchSize, offset]);

      if (batchRes.rows.length === 0) break;

      let batchFailed = 0;
      const docs = [];
      for (const row of batchRes.rows) {
        try {
          if (
            spec.pgTable === 'RefreshToken' &&
            skipExpiredRefreshTokens &&
            row.expiresAt &&
            new Date(row.expiresAt) <= runStartedAt
          ) {
            skippedExpired++;
            continue;
          }
          const doc = spec.transform(row, resolveId, { userEmailMap: approvedUserEmailMap });
          docs.push({ rowId: row.id, doc });
        } catch (err) {
          failed++;
          batchFailed++;
          errors.push({ rowId: row.id, error: err.message });
        }
      }

      let validDocs = docs;
      if (docs.length > 0 && spec.fkFields) {
        const externalParentSets = new Map();

        for (const [fkField, parentTable] of Object.entries(spec.fkFields)) {
          const parentSpec = specByName.get(parentTable);
          if (!parentSpec) continue;

          const knownMappedIds = new Set(Object.values(state.idMap?.[parentTable] || {}).map(String));
          const fkValues = [
            ...new Set(
              docs
                .map(({ doc }) => doc[fkField])
                .filter((v) => v !== undefined && v !== null)
                .map(String)
            ),
          ];
          const unresolvedFkValues = fkValues.filter((id) => !knownMappedIds.has(id));
          let existingParentIds = new Set();
          if (unresolvedFkValues.length > 0) {
            const parentDocs = await parentSpec.model
              .find({ _id: { $in: unresolvedFkValues } })
              .select('_id')
              .lean();
            existingParentIds = new Set((parentDocs || []).map((d) => String(d._id)));
          }
          externalParentSets.set(fkField, { knownMappedIds, existingParentIds, parentTable });
        }

        const rejectedOrphans = new Map();
        const batchSelfValidIds = new Set();

        const checkNonSelfFks = (entry) => {
          for (const [fkField, info] of externalParentSets.entries()) {
            if (spec.selfRefField && fkField === spec.selfRefField) continue;
            const fkVal = entry.doc[fkField];
            const required = isFkRequired(spec, fkField);
            if (fkVal === undefined || fkVal === null) {
              if (required) {
                return {
                  type: 'ORPHAN_REFERENCE',
                  table: spec.pgTable,
                  rowId: entry.rowId,
                  field: fkField,
                  missingParentId: null,
                  parentTable: info.parentTable,
                  required: true,
                };
              }
              continue;
            }
            const fkStr = String(fkVal);
            if (!info.knownMappedIds.has(fkStr) && !info.existingParentIds.has(fkStr)) {
              return {
                type: 'ORPHAN_REFERENCE',
                table: spec.pgTable,
                rowId: entry.rowId,
                field: fkField,
                missingParentId: fkStr,
                parentTable: info.parentTable,
                required,
              };
            }
          }
          return null;
        };

        const orderedValidDocs = [];
        if (spec.selfRefField) {
          const selfInfo = externalParentSets.get(spec.selfRefField);
          let pending = [];
          for (const entry of docs) {
            const nonSelfErr = checkNonSelfFks(entry);
            if (nonSelfErr) {
              rejectedOrphans.set(entry.rowId, nonSelfErr);
            } else {
              pending.push(entry);
            }
          }

          let progressed = true;
          while (progressed && pending.length > 0) {
            progressed = false;
            const nextPending = [];
            for (const entry of pending) {
              const parentVal = entry.doc[spec.selfRefField];
              if (parentVal === undefined || parentVal === null) {
                orderedValidDocs.push(entry);
                batchSelfValidIds.add(String(entry.doc._id));
                progressed = true;
              } else {
                const parentStr = String(parentVal);
                const parentExists =
                  batchSelfValidIds.has(parentStr) ||
                  selfInfo?.knownMappedIds.has(parentStr) ||
                  selfInfo?.existingParentIds.has(parentStr);
                if (parentExists) {
                  orderedValidDocs.push(entry);
                  batchSelfValidIds.add(String(entry.doc._id));
                  progressed = true;
                } else {
                  nextPending.push(entry);
                }
              }
            }
            pending = nextPending;
          }

          for (const entry of pending) {
            rejectedOrphans.set(entry.rowId, {
              type: 'ORPHAN_REFERENCE',
              table: spec.pgTable,
              rowId: entry.rowId,
              field: spec.selfRefField,
              missingParentId: String(entry.doc[spec.selfRefField]),
              parentTable: spec.pgTable,
              required: isFkRequired(spec, spec.selfRefField),
            });
          }
        } else {
          for (const entry of docs) {
            const fkErr = checkNonSelfFks(entry);
            if (fkErr) {
              rejectedOrphans.set(entry.rowId, fkErr);
            } else {
              orderedValidDocs.push(entry);
            }
          }
        }

        for (const conflict of rejectedOrphans.values()) {
          failed++;
          batchFailed++;
          conflicts.push(conflict);
          errors.push({
            rowId: conflict.rowId,
            error: `Unresolved FK ${conflict.field}=${conflict.missingParentId} in ${conflict.parentTable}`,
          });
          logger.warn(
            `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${conflict.rowId}: ${conflict.field}=${conflict.missingParentId} missing in ${conflict.parentTable} (record blocked)`
          );
        }

        validDocs = orderedValidDocs;
      }

      if (validDocs.length > 0) {
        const docIds = validDocs.map(({ doc }) => doc._id);
        let existingQuery = spec.model.find({ _id: { $in: docIds } });
        if (spec.pgTable === 'User') {
          existingQuery = existingQuery.select('+password');
        }
        const existingByIdDocs = await existingQuery.lean();
        const existingByIdMap = new Map((existingByIdDocs || []).map((d) => [String(d._id), d]));

        for (const { rowId, doc } of validDocs) {
          const existingSameId = existingByIdMap.get(String(doc._id));
          if (existingSameId) {
            const differingFields = diffFieldNames(doc, existingSameId);
            if (differingFields.length > 0) {
              const conflict = {
                type: 'SAME_ID_CONTENT_CONFLICT',
                table: spec.pgTable,
                rowId,
                mongoId: String(existingSameId._id),
                differingFields,
              };
              conflicts.push(conflict);
              logger.warn(
                `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${rowId}: preserving existing Atlas document; differing fields=${differingFields.join(',')}`
              );
            }
          }
        }

        if (dryRun) {
          for (const { rowId, doc } of validDocs) {
            if (existingByIdMap.has(String(doc._id))) {
              setMappedId(spec.pgTable, rowId, doc._id);
              skippedDuplicates++;
              continue;
            }
            const existingByUnique = await findExistingByUnique(spec, doc);
            if (existingByUnique) {
              const isUnapprovedUserCollision =
                spec.pgTable === 'User' && !Object.prototype.hasOwnProperty.call(approvedUserIdMap, rowId);
              if (isUnapprovedUserCollision && haltOnUserCollision) {
                failed++;
                batchFailed++;
                const conflict = {
                  type: 'UNRESOLVED_USER_IDENTITY_COLLISION',
                  table: 'User',
                  rowId,
                  mongoId: String(existingByUnique._id),
                  uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                };
                conflicts.push(conflict);
                errors.push({
                  rowId,
                  error: `Unresolved User email collision with Atlas _id=${existingByUnique._id}`,
                });
                logger.warn(
                  `[Migrate DRY-RUN] UNRESOLVED_USER_IDENTITY_COLLISION on User row ${rowId}: email collides with Atlas _id=${existingByUnique._id}. Explicit approval via --user-map is required before migration.`
                );
              } else {
                setMappedId(spec.pgTable, rowId, existingByUnique._id);
                skippedDuplicates++;
                const conflict = {
                  type: 'UNIQUE_KEY_CONFLICT',
                  table: spec.pgTable,
                  rowId,
                  mongoId: String(existingByUnique._id),
                  uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                };
                conflicts.push(conflict);
                logger.warn(
                  `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${rowId}: collides with Atlas _id=${existingByUnique._id} (${conflict.uniqueKey})`
                );
              }
            } else {
              setMappedId(spec.pgTable, rowId, doc._id);
              inserted++;
            }
          }
        } else {
          // Guard against unbackfilled CollaborationRequest rows in Atlas (pairKey: null) before bulkWrite
          const filteredDocs = [];
          for (const entry of validDocs) {
            if (
              spec.pgTable === 'CollaborationRequest' &&
              !existingByIdMap.has(String(entry.doc._id))
            ) {
              const existingPair = await findExistingByUnique(spec, entry.doc);
              if (existingPair && String(existingPair._id) !== String(entry.doc._id)) {
                setMappedId(spec.pgTable, entry.rowId, existingPair._id);
                skippedDuplicates++;
                const conflict = {
                  type: 'UNIQUE_KEY_CONFLICT',
                  table: spec.pgTable,
                  rowId: entry.rowId,
                  mongoId: String(existingPair._id),
                  uniqueKey: buildUniqueKeyString(spec.uniqueFields, entry.doc),
                };
                conflicts.push(conflict);
                logger.warn(
                  `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${entry.rowId}: bidirectional match with Atlas _id=${existingPair._id} (${conflict.uniqueKey})`
                );
                continue;
              }
            }
            filteredDocs.push(entry);
          }

          if (filteredDocs.length > 0) {
            const bulkOps = filteredDocs.map(({ doc }) => ({
              updateOne: {
                filter: { _id: doc._id },
                update: { $setOnInsert: doc },
                upsert: true,
                timestamps: false,
              },
            }));

            try {
              const res = await spec.model.bulkWrite(bulkOps, { ordered: false, timestamps: false });
              const upserted = res.upsertedCount || 0;
              inserted += upserted;
              skippedDuplicates += filteredDocs.length - upserted;
              for (const { rowId, doc } of filteredDocs) {
                setMappedId(spec.pgTable, rowId, doc._id);
              }
            } catch (bulkErr) {
              if (Array.isArray(bulkErr.writeErrors) && bulkErr.writeErrors.length > 0) {
                const failedIndices = new Set(bulkErr.writeErrors.map((e) => e.index));
                const succeededInBulk = filteredDocs.length - failedIndices.size;
                const bulkUpserted =
                  bulkErr.result?.upsertedCount ?? bulkErr.result?.nUpserted ?? 0;
                inserted += bulkUpserted;
                skippedDuplicates += Math.max(0, succeededInBulk - bulkUpserted);
                for (let i = 0; i < filteredDocs.length; i++) {
                  if (!failedIndices.has(i)) {
                    setMappedId(spec.pgTable, filteredDocs[i].rowId, filteredDocs[i].doc._id);
                  }
                }

                // Handle only the failed rows (e.g., unique index collisions with different _id)
                for (const idx of failedIndices) {
                  const entry = filteredDocs[idx];
                  if (!entry) continue;
                  const { rowId, doc } = entry;
                  try {
                    const existing =
                      (await spec.model.findById(doc._id).select('_id').lean()) ||
                      (await findExistingByUnique(spec, doc));

                    if (existing) {
                      const isUnapprovedUserCollision =
                        spec.pgTable === 'User' &&
                        String(existing._id) !== String(doc._id) &&
                        !Object.prototype.hasOwnProperty.call(approvedUserIdMap, rowId);

                      if (isUnapprovedUserCollision && haltOnUserCollision) {
                        failed++;
                        batchFailed++;
                        const conflict = {
                          type: 'UNRESOLVED_USER_IDENTITY_COLLISION',
                          table: 'User',
                          rowId,
                          mongoId: String(existing._id),
                          uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                        };
                        conflicts.push(conflict);
                        errors.push({
                          rowId,
                          error: `Unresolved User email collision with Atlas _id=${existing._id}`,
                        });
                        logger.warn(
                          `[Migrate] UNRESOLVED_USER_IDENTITY_COLLISION on User row ${rowId}: email collides with Atlas _id=${existing._id}. Halting without silent merge.`
                        );
                        continue;
                      }

                      setMappedId(spec.pgTable, rowId, existing._id);
                      skippedDuplicates++;
                      if (String(existing._id) !== String(doc._id)) {
                        const conflict = {
                          type: 'UNIQUE_KEY_CONFLICT',
                          table: spec.pgTable,
                          rowId,
                          mongoId: String(existing._id),
                          uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                        };
                        conflicts.push(conflict);
                        logger.warn(
                          `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${rowId}: collides with Atlas _id=${existing._id} (${conflict.uniqueKey})`
                        );
                      }
                    } else {
                      await spec.model.create([doc], { timestamps: false });
                      setMappedId(spec.pgTable, rowId, doc._id);
                      inserted++;
                    }
                  } catch (rowErr) {
                    if (rowErr.code === 11000) {
                      const existing = await findExistingByUnique(spec, doc);
                      const isUnapprovedUserCollision =
                        spec.pgTable === 'User' &&
                        existing &&
                        String(existing._id) !== String(doc._id) &&
                        !Object.prototype.hasOwnProperty.call(approvedUserIdMap, rowId);

                      if (isUnapprovedUserCollision && haltOnUserCollision) {
                        failed++;
                        batchFailed++;
                        const conflict = {
                          type: 'UNRESOLVED_USER_IDENTITY_COLLISION',
                          table: 'User',
                          rowId,
                          mongoId: String(existing._id),
                          uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                        };
                        conflicts.push(conflict);
                        errors.push({
                          rowId,
                          error: `Unresolved User email collision with Atlas _id=${existing._id}`,
                        });
                        logger.warn(
                          `[Migrate] UNRESOLVED_USER_IDENTITY_COLLISION on User row ${rowId}: email collides with Atlas _id=${existing._id}. Halting without silent merge.`
                        );
                        continue;
                      }

                      if (existing) {
                        setMappedId(spec.pgTable, rowId, existing._id);
                      }
                      skippedDuplicates++;
                      const conflict = {
                        type: 'UNIQUE_KEY_CONFLICT',
                        table: spec.pgTable,
                        rowId,
                        mongoId: existing ? String(existing._id) : null,
                        uniqueKey: buildUniqueKeyString(spec.uniqueFields, doc),
                      };
                      conflicts.push(conflict);
                      logger.warn(
                        `[Migrate] Conflict (${conflict.type}) on ${spec.pgTable} row ${rowId}: ${conflict.uniqueKey || rowErr.message}`
                      );
                    } else {
                      failed++;
                      batchFailed++;
                      errors.push({ rowId, error: rowErr.message });
                    }
                  }
                }
              } else {
                logger.warn(`[Migrate] Batch error on ${spec.pgTable}: ${bulkErr.message}`);
                throw bulkErr;
              }
            }
          }
        }
      }

      if (batchFailed > 0) {
        checkpointLocked = true;
      }
      offset += batchRes.rows.length;
      if (!checkpointLocked) {
        safeCheckpointOffset = offset;
      }

      if (!dryRun) {
        state.completedTables[spec.pgTable] = {
          offset: safeCheckpointOffset,
          done: false,
          sourceCount,
          failed,
        };
        saveState(stateFile, state);
      }
      logger.log(
        `[Migrate${dryRun ? ' DRY-RUN' : ''}] ${spec.pgTable}: processed ${Math.min(offset, sourceCount)}/${sourceCount}`
      );
    }

    if (
      !dryRun &&
      spec.pgTable === 'User' &&
      haltOnUserCollision &&
      conflicts.some((c) => c.type === 'UNRESOLVED_USER_IDENTITY_COLLISION')
    ) {
      const unresolved = conflicts
        .filter((c) => c.type === 'UNRESOLVED_USER_IDENTITY_COLLISION')
        .map((c) => `${c.rowId}->${c.mongoId} (${c.uniqueKey})`)
        .join('; ');
      throw new Error(
        `Halting migration before child tables: unresolved User email collision(s) require human identity decision (${unresolved}). Supply approved mappings via --user-map=<file>.`
      );
    }

    if (failed > 0) {
      tablesWithUnresolvedFailures.add(spec.pgTable);
    }

    if (!dryRun) {
      state.completedTables[spec.pgTable] = {
        offset: failed === 0 ? sourceCount : safeCheckpointOffset,
        done: failed === 0,
        sourceCount,
        failed,
      };
      saveState(stateFile, state);
    }

    report.push({
      table: spec.pgTable,
      sourceCount,
      inserted,
      skippedDuplicates,
      skippedExpired,
      conflictsCount: conflicts.length,
      conflicts,
      failed,
      dryRun,
      errors,
    });
  }

  return { report, idMap: state.idMap, summary: buildMigrationSummary(report) };
};

const main = async () => {
  const cli = parseMigrationCliArgs(process.argv.slice(2));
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
  const pgClient = new Client(buildPgConnectionConfig(pgUrl));

  try {
    await connectToExplicitTargetDb({
      targetDb: cli.targetDb,
      dryRun: cli.dryRun,
      confirmProduction: cli.confirmProduction,
      allowWrites: true,
    });

    await pgClient.connect();
    console.log('[Postgres] Connected successfully (read-only migration source).');

    const stateFile =
      cli.stateFile || path.resolve(__dirname, '../../.migration-checkpoint.json');
    const userIdMap = loadJsonMapFile(cli.userMap, 'user-map');
    const userEmailMap = loadJsonMapFile(cli.userEmailMap, 'user-email-map');

    const { report, summary } = await runMigration({
      pgClient,
      batchSize: cli.batchSize || DEFAULT_BATCH_SIZE,
      stateFile,
      resume: Boolean(cli.resume),
      dryRun: Boolean(cli.dryRun),
      userIdMap,
      userEmailMap,
      skipExpiredRefreshTokens: !cli.includeExpiredTokens,
    });

    console.log(`\n=== MIGRATION SUMMARY${cli.dryRun ? ' (DRY-RUN)' : ''} ===`);
    console.table(
      report.map((r) => ({
        Table: r.table,
        Source: r.sourceCount,
        [cli.dryRun ? 'WouldInsert' : 'Inserted']: r.inserted,
        DuplicatesSkipped: r.skippedDuplicates,
        ExpiredSkipped: r.skippedExpired || 0,
        Conflicts: r.conflictsCount || 0,
        Failed: r.failed,
        Blocked: r.blockedByParentFailure ? 'YES' : 'NO',
      }))
    );

    const allConflicts = report.flatMap((r) => r.conflicts || []);
    if (allConflicts.length > 0) {
      console.warn(`\n=== DETECTED CONFLICTS (${allConflicts.length}) ===`);
      console.table(
        allConflicts.map((c) => ({
          Type: c.type,
          Table: c.table,
          RowId: c.rowId,
          AtlasId: c.mongoId || '-',
          Details: c.differingFields?.join(', ') || c.uniqueKey || `${c.field}=${c.missingParentId}`,
        }))
      );
    }

    if (summary.hasBlockingFailures) {
      console.error(
        `\n[Migrate] Migration finished with ${summary.totalFailed} unresolved blocking failure(s). Returning non-zero exit code.`
      );
      process.exitCode = 1;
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
    console.error('[Migrate] Fatal error:', err.message);
    process.exit(1);
  });
}
