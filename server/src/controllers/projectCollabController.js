import Post from '../models/Post.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import UserSkill from '../models/UserSkill.js';
import Skill from '../models/Skill.js';
import Notification from '../models/Notification.js';
import CollaborationRoom from '../models/CollaborationRoom.js';
import CollaborationRoomMember from '../models/CollaborationRoomMember.js';
import ProjectCollaborationRequest from '../models/ProjectCollaborationRequest.js';
import ProjectContribution from '../models/ProjectContribution.js';
import UserBadge from '../models/UserBadge.js';
import { getIo } from '../socket.js';
import { loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

const BADGE_LEVELS = [
  { key: 'first_collaboration', title: 'First Collaboration', threshold: 1 },
  { key: 'team_player', title: 'Team Player', threshold: 3 },
  { key: 'top_contributor', title: 'Top Contributor', threshold: 5 },
  { key: 'community_star', title: 'Community Star', threshold: 10 },
];

const sanitize = (str, max = 1000) =>
  typeof str === 'string' ? str.trim().slice(0, max) : '';

const emitNotification = async (userId, type, title, content, link = null) => {
  const notif = await Notification.create({ userId, type, title, content, link });
  try {
    const io = getIo();
    if (io) {
      io.to(`user_${userId}`).emit('new_notification', notif);
    }
  } catch {
    // Socket may not be initialized in unit tests
  }
  return notif;
};

export const createRequest = async (req, res, next) => {
  try {
    const applicantId = req.user.id;
    const { projectId, preferredRole, intro, reason, contribution, selectedRepos } = req.body;

    if (!projectId || !preferredRole || !intro || !reason || !contribution) {
      return res.status(400).json({ message: 'All collaboration request fields are required.' });
    }

    const post = await Post.findById(projectId);
    if (!post) {
      return res.status(404).json({ message: 'Project post not found.' });
    }
    if (post.authorId === applicantId) {
      return res.status(400).json({ message: 'You cannot collaborate on your own project.' });
    }

    const existingAccepted = await ProjectCollaborationRequest.findOne({
      projectId,
      applicantId,
      status: 'accepted',
    });
    if (existingAccepted) {
      return res.status(400).json({ message: 'You are already an accepted collaborator on this project.' });
    }

    const userSkills = await UserSkill.find({ userId: applicantId }).lean();
    const skillIds = userSkills.map((us) => us.skillId);
    const skills = await Skill.find({ _id: { $in: skillIds } }).lean();
    const skillsSnapshot = skills.map((s) => s.name);

    const cleanRepos = Array.isArray(selectedRepos)
      ? selectedRepos.slice(0, 6).map((r) => ({
          name: sanitize(r.name, 120),
          url: sanitize(r.url, 300),
          description: sanitize(r.description || '', 300) || null,
          language: sanitize(r.language || '', 60) || null,
        }))
      : [];

    const request = await ProjectCollaborationRequest.create({
      projectId,
      ownerId: post.authorId,
      applicantId,
      preferredRole: sanitize(preferredRole, 100),
      intro: sanitize(intro, 1000),
      reason: sanitize(reason, 1000),
      contribution: sanitize(contribution, 1000),
      skillsSnapshot,
      selectedRepos: cleanRepos,
      status: 'pending',
    });

    await emitNotification(
      post.authorId,
      'collab_request_received',
      'New Project Collaboration Request',
      `${req.user.name || 'A developer'} applied to collaborate as ${request.preferredRole}.`,
      `/collaborations?tab=incoming`
    );

    res.status(201).json(request);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'You already have a pending request for this project.' });
    }
    next(err);
  }
};

export const getMyRequests = async (req, res, next) => {
  try {
    const requests = await ProjectCollaborationRequest.find({ applicantId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    const projectIds = [...new Set(requests.map((r) => r.projectId).filter(Boolean))];
    const ownerIds = [...new Set(requests.map((r) => r.ownerId).filter(Boolean))];
    const [posts, ownersMap, rooms] = await Promise.all([
      projectIds.length > 0 ? Post.find({ _id: { $in: projectIds } }).lean() : Promise.resolve([]),
      loadUsersWithProfilesMap(ownerIds, {
        userFields: 'name',
        profileFields: 'userId targetRole profilePicture',
      }),
      projectIds.length > 0
        ? CollaborationRoom.find({ projectId: { $in: projectIds } }).select('_id projectId').lean()
        : Promise.resolve([]),
    ]);
    const postMap = Object.fromEntries(posts.map((p) => [p._id, p]));
    const roomMap = Object.fromEntries(rooms.map((rm) => [rm.projectId, String(rm._id)]));

    const enriched = requests.map((r) => ({
      ...r,
      id: r._id,
      project: postMap[r.projectId] || null,
      owner: ownersMap.get(r.ownerId) || null,
      roomId: r.status === 'accepted' ? roomMap[r.projectId] || null : null,
    }));
    res.json(enriched);
  } catch (err) {
    next(err);
  }
};

export const getIncomingRequests = async (req, res, next) => {
  try {
    const requests = await ProjectCollaborationRequest.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    const applicantIds = [...new Set(requests.map((r) => r.applicantId).filter(Boolean))];
    const projectIds = [...new Set(requests.map((r) => r.projectId).filter(Boolean))];
    const [usersMap, posts, rooms] = await Promise.all([
      loadUsersWithProfilesMap(applicantIds, {
        userFields: 'name',
        profileFields: 'userId targetRole profilePicture',
      }),
      projectIds.length > 0 ? Post.find({ _id: { $in: projectIds } }).lean() : Promise.resolve([]),
      projectIds.length > 0
        ? CollaborationRoom.find({ projectId: { $in: projectIds } }).select('_id projectId').lean()
        : Promise.resolve([]),
    ]);
    const postMap = Object.fromEntries(posts.map((p) => [p._id, p]));
    const roomMap = Object.fromEntries(rooms.map((rm) => [rm.projectId, String(rm._id)]));

    res.json(
      requests.map((r) => ({
        ...r,
        id: r._id,
        applicant: usersMap.get(r.applicantId) || null,
        project: postMap[r.projectId] || null,
        roomId: r.status === 'accepted' ? roomMap[r.projectId] || null : null,
      }))
    );
  } catch (err) {
    next(err);
  }
};

export const getRequestDetails = async (req, res, next) => {
  try {
    const request = await ProjectCollaborationRequest.findById(req.params.id).lean();
    if (!request) {
      return res.status(404).json({ message: 'Collaboration request not found.' });
    }
    if (request.ownerId !== req.user.id && request.applicantId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this request.' });
    }

    const [applicant, profile, userSkills, post] = await Promise.all([
      User.findById(request.applicantId, 'name email').lean(),
      Profile.findOne({ userId: request.applicantId }).lean(),
      UserSkill.find({ userId: request.applicantId }).lean(),
      Post.findById(request.projectId).lean(),
    ]);

    const skillIds = userSkills.map((us) => us.skillId);
    const skills = await Skill.find({ _id: { $in: skillIds } }).lean();
    const skillMap = Object.fromEntries(skills.map((s) => [s._id, s]));

    const groupedSkills = {
      languages: [],
      frameworks: [],
      libraries: [],
      databases: [],
      tools: [],
      other: [],
    };
    for (const us of userSkills) {
      const s = skillMap[us.skillId];
      if (!s) continue;
      const cat = (s.category || 'other').toLowerCase();
      const bucket = groupedSkills[cat] ? cat : 'other';
      groupedSkills[bucket].push({ name: s.name, level: us.level });
    }

    res.json({
      request,
      project: post,
      applicant: {
        id: applicant?._id,
        name: applicant?.name,
        profile,
        groupedSkills,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const withdrawRequest = async (req, res, next) => {
  try {
    const updated = await ProjectCollaborationRequest.findOneAndUpdate(
      { _id: req.params.id, applicantId: req.user.id, status: 'pending' },
      { $set: { status: 'withdrawn', decidedAt: new Date(), decidedBy: req.user.id } },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Pending request not found or cannot be withdrawn.' });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const acceptRequest = async (req, res, next) => {
  try {
    const updated = await ProjectCollaborationRequest.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id, status: 'pending' },
      { $set: { status: 'accepted', decidedAt: new Date(), decidedBy: req.user.id } },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ message: 'Pending request not found or not authorized.' });
    }

    const post = await Post.findById(updated.projectId).lean();
    const roomName = post?.projectTitle || `Project Room (${updated.projectId.slice(0, 8)})`;

    const room = await CollaborationRoom.findOneAndUpdate(
      { projectId: updated.projectId },
      {
        $setOnInsert: {
          name: roomName,
          description: post?.content?.slice(0, 200) || null,
          creatorId: updated.ownerId,
          projectId: updated.projectId,
          type: 'project',
        },
      },
      { upsert: true, new: true }
    );

    await Promise.all([
      CollaborationRoomMember.updateOne(
        { roomId: room._id, userId: updated.ownerId },
        { $setOnInsert: { roomId: room._id, userId: updated.ownerId, role: 'OWNER' } },
        { upsert: true }
      ),
      CollaborationRoomMember.updateOne(
        { roomId: room._id, userId: updated.applicantId },
        { $setOnInsert: { roomId: room._id, userId: updated.applicantId, role: 'MEMBER' } },
        { upsert: true }
      ),
    ]);

    await emitNotification(
      updated.applicantId,
      'collab_accepted',
      'Collaboration Request Accepted',
      `Your request to join "${roomName}" was accepted!`,
      `/collaborations/${room._id}`
    );

    res.json({ request: updated, room });
  } catch (err) {
    next(err);
  }
};

export const rejectRequest = async (req, res, next) => {
  try {
    const rejectReason = sanitize(req.body?.rejectReason || '', 500) || null;
    const updated = await ProjectCollaborationRequest.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id, status: 'pending' },
      {
        $set: {
          status: 'rejected',
          decidedAt: new Date(),
          decidedBy: req.user.id,
          rejectReason,
        },
      },
      { new: true }
    );
    if (!updated) {
      return res.status(400).json({ message: 'Pending request not found or not authorized.' });
    }

    await emitNotification(
      updated.applicantId,
      'collab_rejected',
      'Collaboration Request Update',
      'Your project collaboration request was not accepted this time.',
      `/feed`
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

export const completeProject = async (req, res, next) => {
  try {
    const post = await Post.findOneAndUpdate(
      { _id: req.params.projectId, authorId: req.user.id },
      { $set: { projectStatus: 'completed', completedAt: new Date() } },
      { new: true }
    );
    if (!post) {
      return res.status(404).json({ message: 'Project not found or not authorized.' });
    }
    res.json(post);
  } catch (err) {
    next(err);
  }
};

export const verifyContribution = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { contributorId, verified } = req.body;

    const post = await Post.findById(projectId).lean();
    if (!post || post.authorId !== req.user.id) {
      return res.status(403).json({ message: 'Only the project owner can verify contributions.' });
    }
    if (post.projectStatus !== 'completed') {
      return res.status(400).json({ message: 'Project must be marked completed before verifying contributors.' });
    }
    if (contributorId === req.user.id) {
      return res.status(400).json({ message: 'Owner cannot verify themselves.' });
    }

    const accepted = await ProjectCollaborationRequest.findOne({
      projectId,
      applicantId: contributorId,
      status: 'accepted',
    }).lean();
    if (!accepted) {
      return res.status(400).json({ message: 'User is not an accepted contributor on this project.' });
    }

    const record = await ProjectContribution.findOneAndUpdate(
      { projectId, contributorId },
      {
        $set: {
          ownerId: req.user.id,
          verified: Boolean(verified),
          verifiedAt: verified ? new Date() : null,
        },
      },
      { upsert: true, new: true }
    );

    const verifiedCount = await ProjectContribution.countDocuments({
      contributorId,
      verified: true,
    });

    const newlyAwarded = [];
    for (const level of BADGE_LEVELS) {
      if (verifiedCount >= level.threshold) {
        const resUpsert = await UserBadge.updateOne(
          { userId: contributorId, badgeKey: level.key },
          {
            $setOnInsert: {
              userId: contributorId,
              badgeKey: level.key,
              title: level.title,
              threshold: level.threshold,
              awardedAt: new Date(),
            },
          },
          { upsert: true }
        );
        if (resUpsert.upsertedCount > 0) {
          newlyAwarded.push(level);
          await emitNotification(
            contributorId,
            'badge_earned',
            `Badge Earned: ${level.title}`,
            `You unlocked "${level.title}" for ${level.threshold} verified completed project(s)!`,
            `/profile`
          );
        }
      }
    }

    res.json({ contribution: record, verifiedCount, newlyAwarded });
  } catch (err) {
    next(err);
  }
};

export const getAchievements = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const [verifiedCount, badges] = await Promise.all([
      ProjectContribution.countDocuments({ contributorId: userId, verified: true }),
      UserBadge.find({ userId }).sort({ threshold: 1 }).lean(),
    ]);

    const nextLevel = BADGE_LEVELS.find((l) => verifiedCount < l.threshold) || null;
    res.json({
      userId,
      totalCompletedProjects: verifiedCount,
      badges,
      nextLevel,
    });
  } catch (err) {
    next(err);
  }
};
