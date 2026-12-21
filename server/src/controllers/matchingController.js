import User from '../models/User.js';
import Topic from '../models/Topic.js';
import UserTopic from '../models/UserTopic.js';
import Domain from '../models/Domain.js';
import UserDomain from '../models/UserDomain.js';
import Skill from '../models/Skill.js';
import UserSkill from '../models/UserSkill.js';
import Profile from '../models/Profile.js';
import CollaborationPreference from '../models/CollaborationPreference.js';
import CollaborationRequest from '../models/CollaborationRequest.js';
import CollaborationRoom from '../models/CollaborationRoom.js';
import CollaborationRoomMember from '../models/CollaborationRoomMember.js';
import Task from '../models/Task.js';
import { collaborationPreferenceSchema } from '../validators/matchingValidator.js';
import { generateMatchExplanation } from '../services/aiMatchingService.js';
import { createNotification } from '../services/notificationService.js';
import {
  escapeRegex,
  formatDoc,
  loadUserDomainsMap,
  loadUserSkillsMap,
  loadUserTopicsMap,
  loadUsersWithProfilesMap,
} from '../utils/dbHelpers.js';

const intersectSets = (currentSet, nextIds) => {
  const nextSet = new Set(nextIds);
  if (currentSet === null) return nextSet;
  return new Set([...currentSet].filter((id) => nextSet.has(id)));
};

export const updatePreferences = async (req, res) => {
  try {
    const data = collaborationPreferenceSchema.parse(req.body);
    const userId = req.user.id;
    const { topics, domains, ...prefData } = data;

    if (topics) {
      const uniqueTopics = [...new Set(topics)];
      const topicDocs =
        uniqueTopics.length > 0
          ? await Topic.find({ name: { $in: uniqueTopics } }).lean()
          : [];
      const topicByName = new Map(topicDocs.map((t) => [t.name, String(t._id)]));
      for (const t of uniqueTopics) {
        if (!topicByName.has(t)) {
          return res.status(400).json({ success: false, message: `Invalid topic: ${t}` });
        }
      }
      await UserTopic.deleteMany({ userId });
      if (uniqueTopics.length > 0) {
        await UserTopic.insertMany(
          uniqueTopics.map((t) => ({ userId, topicId: topicByName.get(t) }))
        );
      }
    }

    if (domains) {
      const uniqueDomains = [...new Set(domains)];
      const domainDocs =
        uniqueDomains.length > 0
          ? await Domain.find({ name: { $in: uniqueDomains } }).lean()
          : [];
      const domainByName = new Map(domainDocs.map((d) => [d.name, String(d._id)]));
      for (const d of uniqueDomains) {
        if (!domainByName.has(d)) {
          return res.status(400).json({ success: false, message: `Invalid domain: ${d}` });
        }
      }
      await UserDomain.deleteMany({ userId });
      if (uniqueDomains.length > 0) {
        await UserDomain.insertMany(
          uniqueDomains.map((d) => ({ userId, domainId: domainByName.get(d) }))
        );
      }
    }

    const preference = await CollaborationPreference.findOneAndUpdate(
      { userId },
      { $set: prefData, $setOnInsert: { userId } },
      { upsert: true, returnDocument: 'after' }
    ).lean();

    res.status(200).json({ success: true, data: formatDoc(preference) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    console.error('Update Preferences Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const [preference, userTopicsMap, userDomainsMap] = await Promise.all([
      CollaborationPreference.findOne({ userId }).lean(),
      loadUserTopicsMap([userId]),
      loadUserDomainsMap([userId]),
    ]);

    const data = preference ? formatDoc(preference) : {};
    data.topics = (userTopicsMap.get(userId) || [])
      .filter((ut) => ut.topic)
      .map((ut) => ut.topic.name);
    data.domains = (userDomainsMap.get(userId) || [])
      .filter((ud) => ud.domain)
      .map((ud) => ud.domain.name);

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Preferences Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getRecommendations = async (req, res) => {
  try {
    const { page = 1, limit = 10, skill, technology, targetRole, interest, topic, domain } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (pageNum - 1) * take;
    const currentUserId = req.user.id;

    const [currentUserDoc, sentRequests, receivedRequests] = await Promise.all([
      User.findById(currentUserId).select('_id').lean(),
      CollaborationRequest.find({ senderId: currentUserId }).select('receiverId').lean(),
      CollaborationRequest.find({ receiverId: currentUserId }).select('senderId').lean(),
    ]);

    if (!currentUserDoc) return res.status(404).json({ success: false, message: 'User not found' });

    const excludeUserIds = new Set([
      currentUserId,
      ...sentRequests.map((r) => r.receiverId),
      ...receivedRequests.map((r) => r.senderId),
    ]);

    let candidateUserIds = null;

    if (skill) {
      const matchedSkills = await Skill.find({
        name: { $regex: escapeRegex(skill), $options: 'i' },
      })
        .select('_id')
        .lean();
      const skillIds = matchedSkills.map((s) => String(s._id));
      const userSkills =
        skillIds.length > 0
          ? await UserSkill.find({ skillId: { $in: skillIds } }).select('userId').lean()
          : [];
      candidateUserIds = intersectSets(candidateUserIds, userSkills.map((us) => us.userId));
    }

    if (targetRole) {
      const profiles = await Profile.find({
        targetRole: { $regex: escapeRegex(targetRole), $options: 'i' },
      })
        .select('userId')
        .lean();
      candidateUserIds = intersectSets(candidateUserIds, profiles.map((p) => p.userId));
    }

    if (technology || interest) {
      const prefQuery = {};
      if (technology) prefQuery.preferredTechs = technology;
      if (interest) prefQuery.projectInterests = interest;
      const prefs = await CollaborationPreference.find(prefQuery).select('userId').lean();
      candidateUserIds = intersectSets(candidateUserIds, prefs.map((p) => p.userId));
    }

    if (topic) {
      const matchedTopics = await Topic.find({
        name: { $regex: escapeRegex(topic), $options: 'i' },
      })
        .select('_id')
        .lean();
      const topicIds = matchedTopics.map((t) => String(t._id));
      const userTopics =
        topicIds.length > 0
          ? await UserTopic.find({ topicId: { $in: topicIds } }).select('userId').lean()
          : [];
      candidateUserIds = intersectSets(candidateUserIds, userTopics.map((ut) => ut.userId));
    }

    if (domain) {
      const matchedDomains = await Domain.find({
        name: { $regex: escapeRegex(domain), $options: 'i' },
      })
        .select('_id')
        .lean();
      const domainIds = matchedDomains.map((d) => String(d._id));
      const userDomains =
        domainIds.length > 0
          ? await UserDomain.find({ domainId: { $in: domainIds } }).select('userId').lean()
          : [];
      candidateUserIds = intersectSets(candidateUserIds, userDomains.map((ud) => ud.userId));
    }

    const userFilter =
      candidateUserIds !== null
        ? { _id: { $in: [...candidateUserIds].filter((id) => !excludeUserIds.has(id)) } }
        : { _id: { $nin: [...excludeUserIds] } };

    const eligibleUserDocs = await User.find(userFilter).select('name').lean();
    const eligibleIds = eligibleUserDocs.map((u) => String(u._id));
    const allUserIds = [currentUserId, ...eligibleIds];

    const [usersMap, skillsMap, topicsMap, domainsMap, prefsDocs] = await Promise.all([
      loadUsersWithProfilesMap(eligibleIds, {
        userFields: 'name',
        profileFields: 'userId bio targetRole profilePicture',
      }),
      loadUserSkillsMap(allUserIds),
      loadUserTopicsMap(allUserIds),
      loadUserDomainsMap(allUserIds),
      CollaborationPreference.find({ userId: { $in: allUserIds } }).lean(),
    ]);

    const prefMap = new Map(prefsDocs.map((p) => [p.userId, formatDoc(p)]));

    const myUserSkills = (skillsMap.get(currentUserId) || []).filter((us) => us.skill);
    const myUserTopics = (topicsMap.get(currentUserId) || []).filter((ut) => ut.topic);
    const myUserDomains = (domainsMap.get(currentUserId) || []).filter((ud) => ud.domain);
    const myPref = prefMap.get(currentUserId);

    const mySkills = myUserSkills.map((us) => us.skill.name.toLowerCase());
    const myLookingFor = (myPref?.lookingForSkills || []).map((s) => s.toLowerCase());
    const myInterests = (myPref?.projectInterests || []).map((i) => i.toLowerCase());
    const myTopics = myUserTopics.map((ut) => ut.topic.name.toLowerCase());
    const myDomains = myUserDomains.map((ud) => ud.domain.name.toLowerCase());

    const scoredMatches = eligibleIds.map((matchId) => {
      const matchUser = usersMap.get(matchId);
      const matchUserSkills = (skillsMap.get(matchId) || []).filter((us) => us.skill);
      const matchUserTopics = (topicsMap.get(matchId) || []).filter((ut) => ut.topic);
      const matchUserDomains = (domainsMap.get(matchId) || []).filter((ud) => ud.domain);
      const matchPref = prefMap.get(matchId);

      let score = 0;
      const matchSkills = matchUserSkills.map((us) => us.skill.name.toLowerCase());
      const matchLookingFor = (matchPref?.lookingForSkills || []).map((s) => s.toLowerCase());
      const matchInterests = (matchPref?.projectInterests || []).map((i) => i.toLowerCase());
      const matchTopics = matchUserTopics.map((ut) => ut.topic.name.toLowerCase());
      const matchDomains = matchUserDomains.map((ud) => ud.domain.name.toLowerCase());

      const complementaryForThem = matchLookingFor.filter((s) => mySkills.includes(s));
      score += complementaryForThem.length * 2;

      const complementaryForMe = matchSkills.filter((s) => myLookingFor.includes(s));
      score += complementaryForMe.length * 2;

      const sharedInterests = matchInterests.filter((i) => myInterests.includes(i));
      score += sharedInterests.length;

      const sharedSkills = matchSkills.filter((s) => mySkills.includes(s));
      score += sharedSkills.length * 0.5;

      const sharedTopics = matchTopics.filter((t) => myTopics.includes(t));
      score += sharedTopics.length * 1.5;

      const sharedDomains = matchDomains.filter((d) => myDomains.includes(d));
      score += sharedDomains.length * 1.5;

      const matchData = {
        sharedSkills: myUserSkills
          .filter((us) => sharedSkills.includes(us.skill.name.toLowerCase()))
          .map((us) => us.skill.name),
        sharedTopics: myUserTopics
          .filter((ut) => sharedTopics.includes(ut.topic.name.toLowerCase()))
          .map((ut) => ut.topic.name),
        sharedDomains: myUserDomains
          .filter((ud) => sharedDomains.includes(ud.domain.name.toLowerCase()))
          .map((ud) => ud.domain.name),
        complementarySkills: matchUserSkills
          .filter((us) => complementaryForMe.includes(us.skill.name.toLowerCase()))
          .map((us) => us.skill.name),
      };

      return {
        id: matchId,
        name: matchUser?.name,
        profile: matchUser?.profile || null,
        skills: matchUserSkills.map((us) => us.skill.name),
        score,
        matchData,
      };
    });

    scoredMatches.sort((a, b) => b.score - a.score);

    const paginatedMatches = scoredMatches.slice(skip, skip + take);
    const recommendations = paginatedMatches.map((matchedUser) => ({
      id: matchedUser.id,
      name: matchedUser.name,
      profile: matchedUser.profile,
      skills: matchedUser.skills,
      matchScore:
        matchedUser.score > 0
          ? Math.min(99, Math.round(matchedUser.score * 12 + 40))
          : 0,
      matchData: matchedUser.matchData,
    }));

    res.status(200).json({
      success: true,
      data: recommendations,
      aiAvailable: true,
      page: pageNum,
      totalPages: Math.ceil(scoredMatches.length / take),
    });
  } catch (error) {
    console.error('Recommendations Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getMatchExplanation = async (req, res) => {
  try {
    const { matchedUserId } = req.params;
    const currentUserId = req.user.id;

    if (!matchedUserId) return res.status(400).json({ success: false, message: 'Missing user id' });

    const bothIds = [currentUserId, matchedUserId];
    const [users, skillsMap, topicsMap, domainsMap, prefsDocs, matchedProfile] = await Promise.all([
      User.find({ _id: { $in: bothIds } }).select('name').lean(),
      loadUserSkillsMap(bothIds),
      loadUserTopicsMap(bothIds),
      loadUserDomainsMap(bothIds),
      CollaborationPreference.find({ userId: { $in: bothIds } }).lean(),
      Profile.findOne({ userId: matchedUserId }).lean(),
    ]);

    const userById = new Map(users.map((u) => [String(u._id), formatDoc(u)]));
    const currentUserDoc = userById.get(currentUserId);
    const matchedUserDoc = userById.get(matchedUserId);

    if (!currentUserDoc || !matchedUserDoc) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const prefByUser = new Map(prefsDocs.map((p) => [p.userId, formatDoc(p)]));

    const currentUserFull = {
      ...currentUserDoc,
      userSkills: (skillsMap.get(currentUserId) || []).filter((us) => us.skill),
      userTopics: (topicsMap.get(currentUserId) || []).filter((ut) => ut.topic),
      userDomains: (domainsMap.get(currentUserId) || []).filter((ud) => ud.domain),
      collaborationPreference: prefByUser.get(currentUserId) || null,
    };

    const matchedUser = {
      ...matchedUserDoc,
      userSkills: (skillsMap.get(matchedUserId) || []).filter((us) => us.skill),
      userTopics: (topicsMap.get(matchedUserId) || []).filter((ut) => ut.topic),
      userDomains: (domainsMap.get(matchedUserId) || []).filter((ud) => ud.domain),
      collaborationPreference: prefByUser.get(matchedUserId) || null,
      profile: matchedProfile ? formatDoc(matchedProfile) : null,
    };

    const mySkillNames = new Set(currentUserFull.userSkills.map((us) => us.skill.name.toLowerCase()));
    const theirSkillNames = new Set(matchedUser.userSkills.map((us) => us.skill.name.toLowerCase()));
    const myLookingForSet = new Set(
      (currentUserFull.collaborationPreference?.lookingForSkills || []).map((s) => s.toLowerCase())
    );
    const theirLookingForSet = new Set(
      (matchedUser.collaborationPreference?.lookingForSkills || []).map((s) => s.toLowerCase())
    );
    const myTopicSet = new Set(currentUserFull.userTopics.map((ut) => ut.topic.name.toLowerCase()));
    const theirTopicSet = new Set(matchedUser.userTopics.map((ut) => ut.topic.name.toLowerCase()));
    const myDomainSet = new Set(currentUserFull.userDomains.map((ud) => ud.domain.name.toLowerCase()));
    const theirDomainSet = new Set(matchedUser.userDomains.map((ud) => ud.domain.name.toLowerCase()));
    const myInterestSet = new Set(
      (currentUserFull.collaborationPreference?.projectInterests || []).map((i) => i.toLowerCase())
    );
    const theirInterestSet = new Set(
      (matchedUser.collaborationPreference?.projectInterests || []).map((i) => i.toLowerCase())
    );

    const hasRealOverlap =
      [...mySkillNames].some((s) => theirSkillNames.has(s) || theirLookingForSet.has(s)) ||
      [...theirSkillNames].some((s) => myLookingForSet.has(s)) ||
      [...myTopicSet].some((t) => theirTopicSet.has(t)) ||
      [...myDomainSet].some((d) => theirDomainSet.has(d)) ||
      [...myInterestSet].some((i) => theirInterestSet.has(i));

    if (!hasRealOverlap) {
      return res.status(200).json({ success: true, explanation: null });
    }

    const { text: explanation, success } = await generateMatchExplanation(currentUserFull, matchedUser);

    res.status(200).json({ success, explanation });
  } catch (err) {
    console.error('Explanation Error:', err);
    res.status(500).json({
      success: false,
      explanation: null,
    });
  }
};

export const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.params;
    const senderId = req.user.id;

    if (senderId === receiverId) return res.status(400).json({ success: false, message: 'Cannot request yourself' });

    const [existing, reverseExisting] = await Promise.all([
      CollaborationRequest.findOne({ senderId, receiverId }).select('_id').lean(),
      CollaborationRequest.findOne({ senderId: receiverId, receiverId: senderId }).select('_id').lean(),
    ]);

    if (existing) return res.status(400).json({ success: false, message: 'Request already sent' });
    if (reverseExisting) return res.status(400).json({ success: false, message: 'User already requested you' });

    const request = await CollaborationRequest.create({ senderId, receiverId });

    await createNotification({
      userId: receiverId,
      type: 'COLLABORATION_REQUEST',
      title: 'New Collaboration Request',
      message: `${req.user.name || 'Someone'} sent you a collaboration request.`,
      link: '/collaborations?tab=incoming',
    });

    res.status(201).json({ success: true, data: formatDoc(request) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Request already sent' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await CollaborationRequest.findById(requestId).lean();
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.receiverId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    const updated = await CollaborationRequest.findOneAndUpdate(
      { _id: requestId, receiverId: req.user.id, status: 'PENDING' },
      { $set: { status: 'ACCEPTED' } },
      { returnDocument: 'after' }
    ).lean();
    if (!updated) {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    await createNotification({
      userId: request.senderId,
      type: 'COLLABORATION_ACCEPTED',
      title: 'Collaboration Accepted',
      message: `${req.user.name || 'Someone'} accepted your collaboration request.`,
      link: `/collaborations/${requestId}`,
    });

    res.status(200).json({ success: true, data: formatDoc(updated) });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    const request = await CollaborationRequest.findById(requestId).lean();
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.receiverId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    const updated = await CollaborationRequest.findOneAndUpdate(
      { _id: requestId, receiverId: req.user.id, status: 'PENDING' },
      { $set: { status: 'REJECTED' } },
      { returnDocument: 'after' }
    ).lean();
    if (!updated) {
      return res.status(400).json({ success: false, message: 'Request is no longer pending' });
    }

    res.status(200).json({ success: true, data: formatDoc(updated) });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getIncomingRequests = async (req, res) => {
  try {
    const requestDocs = await CollaborationRequest.find({
      receiverId: req.user.id,
      status: 'PENDING',
    }).lean();

    const senderMap = await loadUsersWithProfilesMap(
      requestDocs.map((r) => r.senderId),
      { userFields: 'name', profileFields: 'userId targetRole profilePicture' }
    );

    const requests = requestDocs.map((doc) => {
      const item = formatDoc(doc);
      item.sender = senderMap.get(item.senderId) || null;
      return item;
    });

    res.status(200).json({ success: true, data: requests });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getOutgoingRequests = async (req, res) => {
  try {
    const requestDocs = await CollaborationRequest.find({
      senderId: req.user.id,
    }).lean();

    const receiverMap = await loadUsersWithProfilesMap(
      requestDocs.map((r) => r.receiverId),
      { userFields: 'name', profileFields: 'userId targetRole profilePicture' }
    );

    const requests = requestDocs.map((doc) => {
      const item = formatDoc(doc);
      item.receiver = receiverMap.get(item.receiverId) || null;
      return item;
    });

    res.status(200).json({ success: true, data: requests });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getAcceptedRequests = async (req, res) => {
  try {
    const requestDocs = await CollaborationRequest.find({
      status: 'ACCEPTED',
      $or: [{ senderId: req.user.id }, { receiverId: req.user.id }],
    }).lean();

    const userIds = [];
    for (const r of requestDocs) {
      userIds.push(r.senderId, r.receiverId);
    }
    const usersMap = await loadUsersWithProfilesMap(userIds, {
      userFields: 'name email',
      profileFields: 'userId targetRole profilePicture',
    });

    const requests = requestDocs.map((doc) => {
      const item = formatDoc(doc);
      item.sender = usersMap.get(item.senderId) || null;
      item.receiver = usersMap.get(item.receiverId) || null;
      return item;
    });

    res.status(200).json({ success: true, data: requests });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getWorkspace = async (req, res) => {
  try {
    const { id } = req.params;
    const workspaceDoc = await CollaborationRequest.findById(id).lean();

    if (!workspaceDoc) {
      const roomDoc = await CollaborationRoom.findById(id).lean();
      if (!roomDoc) {
        return res.status(404).json({ success: false, message: 'Workspace not found' });
      }

      const members = await CollaborationRoomMember.find({ roomId: id }).lean();
      const memberIds = [...new Set([roomDoc.creatorId, ...members.map((m) => m.userId)])];
      if (!memberIds.includes(req.user.id)) {
        return res.status(403).json({ success: false, message: 'Not authorized' });
      }

      const [usersMap, skillsMap, taskDocs, linkedPost] = await Promise.all([
        loadUsersWithProfilesMap(memberIds, {
          userFields: 'name',
          profileFields: 'userId targetRole profilePicture',
        }),
        loadUserSkillsMap(memberIds),
        Task.find({ $or: [{ workspaceId: id }, { roomId: id }] }).select('status').lean(),
        roomDoc.projectId
          ? Post.findById(roomDoc.projectId).select('projectTitle content').lean()
          : Promise.resolve(null),
      ]);

      const attachSkills = (u) =>
        u ? { ...u, userSkills: skillsMap.get(u.id) || [] } : null;

      const ownerId = roomDoc.creatorId;
      const otherMemberId = memberIds.find((mId) => mId !== ownerId) || ownerId;
      const formattedRoom = formatDoc(roomDoc);
      if (linkedPost?.projectTitle) {
        formattedRoom.name = linkedPost.projectTitle;
      } else if (!formattedRoom.name || /^Project Room \([a-f0-9-]+\)$/i.test(formattedRoom.name)) {
        formattedRoom.name = linkedPost?.content
          ? linkedPost.content.trim().slice(0, 48)
          : 'Project Workspace';
      }

      return res.status(200).json({
        success: true,
        data: {
          ...formattedRoom,
          isProjectRoom: true,
          senderId: ownerId,
          receiverId: otherMemberId,
          sender: attachSkills(usersMap.get(ownerId)),
          receiver: attachSkills(usersMap.get(otherMemberId)),
          members: memberIds.map((mId) => attachSkills(usersMap.get(mId))).filter(Boolean),
          tasks: taskDocs.map((t) => ({ id: String(t._id), status: t.status })),
        },
      });
    }

    if (workspaceDoc.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Collaboration not accepted' });
    if (workspaceDoc.senderId !== req.user.id && workspaceDoc.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const memberIds = [workspaceDoc.senderId, workspaceDoc.receiverId];
    const [usersMap, skillsMap, taskDocs] = await Promise.all([
      loadUsersWithProfilesMap(memberIds, {
        userFields: 'name',
        profileFields: 'userId targetRole profilePicture',
      }),
      loadUserSkillsMap(memberIds),
      Task.find({ workspaceId: id }).select('status').lean(),
    ]);

    const workspace = formatDoc(workspaceDoc);
    const attachSkills = (u) =>
      u ? { ...u, userSkills: skillsMap.get(u.id) || [] } : null;

    workspace.sender = attachSkills(usersMap.get(workspace.senderId));
    workspace.receiver = attachSkills(usersMap.get(workspace.receiverId));
    workspace.tasks = taskDocs.map((t) => ({ id: String(t._id), status: t.status }));

    res.status(200).json({ success: true, data: workspace });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
