import User from '../models/User.js';
import Profile from '../models/Profile.js';
import UserSkill from '../models/UserSkill.js';
import Skill from '../models/Skill.js';
import UserTopic from '../models/UserTopic.js';
import Topic from '../models/Topic.js';
import UserDomain from '../models/UserDomain.js';
import Domain from '../models/Domain.js';

export const escapeRegex = (str = '') => {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

export const isValidId = (id) => {
  return typeof id === 'string' && id.trim().length > 0;
};

/**
 * Converts a Mongoose document or lean object into a clean API object with `id`.
 */
export const formatDoc = (doc) => {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject({ virtuals: true }) : { ...doc };
  if (obj._id !== undefined) {
    obj.id = String(obj._id);
  }
  delete obj.__v;
  delete obj.password;
  return obj;
};

export const formatDocs = (docs = []) => docs.map(formatDoc).filter(Boolean);

/**
 * Batch-loads users and their profiles into a Map<userId, formattedUserWithProfile>.
 * Prevents N+1 queries across controllers and socket handlers.
 */
export const loadUsersWithProfilesMap = async (
  userIds,
  { userFields = 'name', profileFields = 'userId profilePicture' } = {}
) => {
  const uniqueIds = [...new Set((userIds || []).filter(isValidId))];
  if (uniqueIds.length === 0) return new Map();

  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: uniqueIds } }).select(userFields).lean(),
    profileFields
      ? Profile.find({ userId: { $in: uniqueIds } })
          .select(profileFields.includes('userId') ? profileFields : `userId ${profileFields}`)
          .lean()
      : Promise.resolve([]),
  ]);

  const profileByUserId = new Map();
  for (const p of profiles) {
    const formattedProfile = formatDoc(p);
    // Keep only requested profile fields (plus id if not excluded) if caller expects narrow object
    profileByUserId.set(p.userId, formattedProfile);
  }

  const userMap = new Map();
  for (const u of users) {
    const formattedUser = formatDoc(u);
    if (profileFields) {
      const prof = profileByUserId.get(formattedUser.id) || null;
      if (prof) {
        const picked = {};
        const wanted = profileFields.split(/\s+/).filter((f) => f && f !== 'userId');
        for (const field of wanted) {
          picked[field] = prof[field] ?? null;
        }
        formattedUser.profile = picked;
      } else {
        formattedUser.profile = null;
      }
    }
    userMap.set(formattedUser.id, formattedUser);
  }

  return userMap;
};

/**
 * Batch-loads userSkills (with skill populated) grouped by userId.
 */
export const loadUserSkillsMap = async (userIds) => {
  const uniqueIds = [...new Set((userIds || []).filter(isValidId))];
  const map = new Map(uniqueIds.map((id) => [id, []]));
  if (uniqueIds.length === 0) return map;

  const userSkills = await UserSkill.find({ userId: { $in: uniqueIds } }).lean();
  const skillIds = [...new Set(userSkills.map((us) => us.skillId).filter(Boolean))];
  const skills = skillIds.length > 0 ? await Skill.find({ _id: { $in: skillIds } }).lean() : [];
  const skillMap = new Map(skills.map((s) => [String(s._id), formatDoc(s)]));

  for (const us of userSkills) {
    const item = formatDoc(us);
    item.skill = skillMap.get(us.skillId) || null;
    if (!map.has(us.userId)) map.set(us.userId, []);
    map.get(us.userId).push(item);
  }

  return map;
};

/**
 * Batch-loads userTopics (with topic populated) grouped by userId.
 */
export const loadUserTopicsMap = async (userIds) => {
  const uniqueIds = [...new Set((userIds || []).filter(isValidId))];
  const map = new Map(uniqueIds.map((id) => [id, []]));
  if (uniqueIds.length === 0) return map;

  const userTopics = await UserTopic.find({ userId: { $in: uniqueIds } }).lean();
  const topicIds = [...new Set(userTopics.map((ut) => ut.topicId).filter(Boolean))];
  const topics = topicIds.length > 0 ? await Topic.find({ _id: { $in: topicIds } }).lean() : [];
  const topicMap = new Map(topics.map((t) => [String(t._id), formatDoc(t)]));

  for (const ut of userTopics) {
    const item = formatDoc(ut);
    item.topic = topicMap.get(ut.topicId) || null;
    if (!map.has(ut.userId)) map.set(ut.userId, []);
    map.get(ut.userId).push(item);
  }

  return map;
};

/**
 * Batch-loads userDomains (with domain populated) grouped by userId.
 */
export const loadUserDomainsMap = async (userIds) => {
  const uniqueIds = [...new Set((userIds || []).filter(isValidId))];
  const map = new Map(uniqueIds.map((id) => [id, []]));
  if (uniqueIds.length === 0) return map;

  const userDomains = await UserDomain.find({ userId: { $in: uniqueIds } }).lean();
  const domainIds = [...new Set(userDomains.map((ud) => ud.domainId).filter(Boolean))];
  const domains = domainIds.length > 0 ? await Domain.find({ _id: { $in: domainIds } }).lean() : [];
  const domainMap = new Map(domains.map((d) => [String(d._id), formatDoc(d)]));

  for (const ud of userDomains) {
    const item = formatDoc(ud);
    item.domain = domainMap.get(ud.domainId) || null;
    if (!map.has(ud.userId)) map.set(ud.userId, []);
    map.get(ud.userId).push(item);
  }

  return map;
};

/**
 * Extracts the first human-readable validation message from a ZodError across Zod v3/v4.
 */
export const getZodErrorMessage = (error, fallback = 'Validation error') => {
  return (error?.issues || error?.errors)?.[0]?.message || fallback;
};

/**
 * Atomically retrieves or inserts a named lookup entity (Topic, Domain, Skill),
 * retrying a lookup on MongoDB E11000 duplicate-key races under concurrent writes.
 */
export const upsertNamedEntity = async (Model, rawName) => {
  const name = String(rawName).trim();
  if (!name) return null;

  try {
    return await Model.findOneAndUpdate(
      { name },
      { $setOnInsert: { name } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await Model.findOne({ name }).lean();
      if (existing) return existing;
    }
    throw error;
  }
};
