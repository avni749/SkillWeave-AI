import Profile from '../models/Profile.js';
import Skill from '../models/Skill.js';
import UserSkill from '../models/UserSkill.js';
import User from '../models/User.js';
import { profileSchema } from '../validators/profileValidator.js';
import {
  escapeRegex,
  formatDoc,
  getZodErrorMessage,
  loadUserSkillsMap,
  loadUsersWithProfilesMap,
  upsertNamedEntity,
} from '../utils/dbHelpers.js';

const syncUserSkills = async (userId, skills) => {
  if (!Array.isArray(skills) || skills.length === 0) {
    await UserSkill.deleteMany({ userId });
    return;
  }

  const seenSkillIds = new Set();
  const seenSkillNamesLower = new Set();
  const userSkillsToInsert = [];

  for (const skill of skills) {
    const skillName = String(skill?.name || '').trim();
    const skillNameLower = skillName.toLowerCase();
    if (!skillName || seenSkillNamesLower.has(skillNameLower)) continue;
    seenSkillNamesLower.add(skillNameLower);

    const skillRecord = await upsertNamedEntity(Skill, skillName);
    if (!skillRecord) continue;

    const skillId = String(skillRecord._id);
    if (seenSkillIds.has(skillId)) continue;
    seenSkillIds.add(skillId);

    userSkillsToInsert.push({
      userId,
      skillId,
      level: skill.level || 'Beginner',
    });
  }

  await UserSkill.deleteMany({ userId });
  if (userSkillsToInsert.length > 0) {
    await UserSkill.insertMany(userSkillsToInsert);
  }
};

export const createProfile = async (req, res) => {
  try {
    const validatedData = profileSchema.parse(req.body);
    const { skills, ...profileData } = validatedData;
    const userId = req.user.id;

    const existingProfile = await Profile.findOne({ userId }).select('_id').lean();
    if (existingProfile) {
      return res.status(400).json({ success: false, message: 'Profile already exists' });
    }

    const profileDoc = await Profile.create({
      ...profileData,
      userId,
    });

    if (skills && skills.length > 0) {
      await syncUserSkills(userId, skills);
    }

    res.status(201).json({ success: true, profile: formatDoc(profileDoc) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Profile already exists' });
    }
    console.error('Create Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const [profileDoc, userDoc, userSkillsMap] = await Promise.all([
      Profile.findOne({ userId }).lean(),
      User.findById(userId).select('name email').lean(),
      loadUserSkillsMap([userId]),
    ]);

    if (!profileDoc) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const profile = formatDoc(profileDoc);
    profile.user = userDoc
      ? {
          ...formatDoc(userDoc),
          userSkills: userSkillsMap.get(userId) || [],
        }
      : null;

    res.status(200).json({ success: true, profile });
  } catch (error) {
    console.error('Get Me Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const validatedData = profileSchema.parse(req.body);
    const { skills, ...profileData } = validatedData;
    const userId = req.user.id;

    const existing = await Profile.findOne({ userId }).select('_id').lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const updatedDoc = await Profile.findOneAndUpdate(
      { userId },
      { $set: profileData },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (skills) {
      await syncUserSkills(userId, skills);
    }

    const [userDoc, userSkillsMap] = await Promise.all([
      User.findById(userId).select('name').lean(),
      loadUserSkillsMap([userId]),
    ]);

    const updatedProfile = formatDoc(updatedDoc);
    updatedProfile.user = userDoc
      ? {
          ...formatDoc(userDoc),
          userSkills: userSkillsMap.get(userId) || [],
        }
      : null;

    res.status(200).json({ success: true, profile: updatedProfile });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Concurrent profile update conflict, please retry' });
    }
    console.error('Update Profile Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getProfileById = async (req, res) => {
  try {
    const { userId } = req.params;
    const [profileDoc, userDoc, userSkillsMap] = await Promise.all([
      Profile.findOne({ userId }).lean(),
      User.findById(userId).select('name').lean(),
      loadUserSkillsMap([userId]),
    ]);

    if (!profileDoc) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const profile = formatDoc(profileDoc);
    profile.user = userDoc
      ? {
          ...formatDoc(userDoc),
          userSkills: userSkillsMap.get(userId) || [],
        }
      : null;

    res.status(200).json({ success: true, profile });
  } catch (error) {
    console.error('Get Profile By Id Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const searchProfiles = async (req, res) => {
  try {
    const { name, skills, targetRole, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * take;

    const query = {};

    if (targetRole) {
      query.targetRole = { $regex: escapeRegex(targetRole), $options: 'i' };
    }

    let constrainedUserIds = null;

    if (name) {
      const matchedUsers = await User.find({
        name: { $regex: escapeRegex(name), $options: 'i' },
      })
        .select('_id')
        .lean();
      constrainedUserIds = new Set(matchedUsers.map((u) => String(u._id)));
    }

    if (skills) {
      const skillsArray = (Array.isArray(skills) ? skills : skills.split(','))
        .map((s) => s.trim())
        .filter(Boolean);
      const skillRegexes = skillsArray.map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i'));
      const matchedSkills = await Skill.find({ name: { $in: skillRegexes } })
        .select('_id')
        .lean();
      const skillIds = matchedSkills.map((s) => String(s._id));
      const matchedUserSkills =
        skillIds.length > 0
          ? await UserSkill.find({ skillId: { $in: skillIds } }).select('userId').lean()
          : [];
      const skillUserIds = new Set(matchedUserSkills.map((us) => us.userId));

      if (constrainedUserIds === null) {
        constrainedUserIds = skillUserIds;
      } else {
        constrainedUserIds = new Set([...constrainedUserIds].filter((id) => skillUserIds.has(id)));
      }
    }

    if (constrainedUserIds !== null) {
      query.userId = { $in: [...constrainedUserIds] };
    }

    const [profileDocs, total] = await Promise.all([
      Profile.find(query).skip(skip).limit(take).lean(),
      Profile.countDocuments(query),
    ]);

    const userIds = profileDocs.map((p) => p.userId);
    const [usersMap, userSkillsMap] = await Promise.all([
      loadUsersWithProfilesMap(userIds, { userFields: 'name', profileFields: null }),
      loadUserSkillsMap(userIds),
    ]);

    const profiles = profileDocs.map((p) => {
      const formatted = formatDoc(p);
      const userObj = usersMap.get(formatted.userId);
      formatted.user = userObj
        ? {
            id: userObj.id,
            name: userObj.name,
            userSkills: userSkillsMap.get(formatted.userId) || [],
          }
        : null;
      return formatted;
    });

    res.status(200).json({
      success: true,
      count: profiles.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / take),
      profiles,
    });
  } catch (error) {
    console.error('Search Profiles Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateAvatar = async (req, res) => {
  try {
    const userId = req.user.id;
    const { profilePicture } = req.body;

    if (!profilePicture) {
      await Profile.findOneAndUpdate(
        { userId },
        { $set: { profilePicture: null } },
        { returnDocument: 'after', runValidators: true }
      );
      return res.status(200).json({ success: true, profilePicture: null });
    }

    if (typeof profilePicture !== 'string' || !profilePicture.startsWith('data:image/')) {
      return res.status(400).json({ success: false, message: 'Invalid image format' });
    }

    const allowedTypes = ['data:image/jpeg;base64,', 'data:image/png;base64,', 'data:image/webp;base64,'];
    const isValidType = allowedTypes.some((type) => profilePicture.startsWith(type));
    if (!isValidType) {
      return res.status(400).json({ success: false, message: 'Only JPG, PNG, and WEBP formats are allowed' });
    }

    if (profilePicture.length > 7000000) {
      return res.status(400).json({ success: false, message: 'Image size must be less than 5MB' });
    }

    const profile = await Profile.findOneAndUpdate(
      { userId },
      { $set: { profilePicture }, $setOnInsert: { userId } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    res.status(200).json({ success: true, profilePicture: profile.profilePicture });
  } catch (error) {
    console.error('Update Avatar Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
