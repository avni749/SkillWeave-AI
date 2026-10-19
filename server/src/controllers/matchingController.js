import prisma from '../config/prisma.js';
import { collaborationPreferenceSchema } from '../validators/matchingValidator.js';
import { generateMatchExplanation } from '../services/aiMatchingService.js';
import { createNotification } from '../services/notificationService.js';

export const updatePreferences = async (req, res) => {
  try {
    const data = collaborationPreferenceSchema.parse(req.body);
    const userId = req.user.id;
    const { topics, domains, ...prefData } = data;

    const preference = await prisma.collaborationPreference.upsert({
      where: { userId },
      update: prefData,
      create: { ...prefData, userId }
    });

    if (topics) {
      await prisma.userTopic.deleteMany({ where: { userId } });
      for (const t of topics) {
        const topicRecord = await prisma.topic.findUnique({ where: { name: t } });
        if (!topicRecord) {
          return res.status(400).json({ success: false, message: `Invalid topic: ${t}` });
        }
        await prisma.userTopic.create({
          data: { userId, topicId: topicRecord.id }
        });
      }
    }

    if (domains) {
      await prisma.userDomain.deleteMany({ where: { userId } });
      for (const d of domains) {
        const domainRecord = await prisma.domain.findUnique({ where: { name: d } });
        if (!domainRecord) {
          return res.status(400).json({ success: false, message: `Invalid domain: ${d}` });
        }
        await prisma.userDomain.create({
          data: { userId, domainId: domainRecord.id }
        });
      }
    }

    res.status(200).json({ success: true, data: preference });
  } catch (error) {
    if (error.name === 'ZodError') return res.status(400).json({ success: false, message: error.errors[0].message });
    console.error('Update Preferences Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getPreferences = async (req, res) => {
  try {
    const preference = await prisma.collaborationPreference.findUnique({
      where: { userId: req.user.id }
    });
    
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        userTopics: { include: { topic: true } },
        userDomains: { include: { domain: true } }
      }
    });

    const data = preference || {};
    data.topics = user.userTopics.map(ut => ut.topic.name) || [];
    data.domains = user.userDomains.map(ud => ud.domain.name) || [];

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Get Preferences Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getRecommendations = async (req, res) => {
  try {
    const { page = 1, limit = 10, skill, technology, targetRole, interest, topic, domain } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);
    const currentUserId = req.user.id;

    const currentUser = await prisma.user.findUnique({
      where: { id: currentUserId },
      include: {
        userSkills: { include: { skill: true } },
        collaborationPreference: true,
        sentRequests: { select: { receiverId: true } },
        receivedRequests: { select: { senderId: true } }
      }
    });

    if (!currentUser) return res.status(404).json({ success: false, message: 'User not found' });

    // Exclude self and users already interacted with
    const excludeUserIds = [
      currentUserId,
      ...currentUser.sentRequests.map(r => r.receiverId),
      ...currentUser.receivedRequests.map(r => r.senderId)
    ];

    const whereClause = {
      id: { notIn: excludeUserIds }
    };

    if (skill) whereClause.userSkills = { some: { skill: { name: { contains: skill, mode: 'insensitive' } } } };
    if (targetRole) whereClause.profile = { targetRole: { contains: targetRole, mode: 'insensitive' } };
    
    if (technology || interest || topic || domain) {
      whereClause.collaborationPreference = {};
      if (technology) whereClause.collaborationPreference.preferredTechs = { has: technology };
      if (interest) whereClause.collaborationPreference.projectInterests = { has: interest };
    }
    
    if (topic) whereClause.userTopics = { some: { topic: { name: { contains: topic, mode: 'insensitive' } } } };
    if (domain) whereClause.userDomains = { some: { domain: { name: { contains: domain, mode: 'insensitive' } } } };

    // Fetch pool of potential matches
    const allEligibleMatches = await prisma.user.findMany({
      where: whereClause,
      include: {
        profile: { select: { bio: true, targetRole: true, profilePicture: true } },
        userSkills: { include: { skill: true } },
        userTopics: { include: { topic: true } },
        userDomains: { include: { domain: true } },
        collaborationPreference: true
      }
    });

    const currentUserFull = await prisma.user.findUnique({
      where: { id: currentUserId },
      include: {
        userSkills: { include: { skill: true } },
        userTopics: { include: { topic: true } },
        userDomains: { include: { domain: true } },
        collaborationPreference: true
      }
    });

    // Ranking algorithm based on overlap and complementary skills
    const mySkills = currentUserFull.userSkills.map(us => us.skill.name.toLowerCase());
    const myLookingFor = currentUserFull.collaborationPreference?.lookingForSkills.map(s => s.toLowerCase()) || [];
    const myInterests = currentUserFull.collaborationPreference?.projectInterests.map(i => i.toLowerCase()) || [];
    const myTopics = currentUserFull.userTopics.map(ut => ut.topic.name.toLowerCase());
    const myDomains = currentUserFull.userDomains.map(ud => ud.domain.name.toLowerCase());

    const scoredMatches = allEligibleMatches.map(match => {
      let score = 0;
      const matchSkills = match.userSkills.map(us => us.skill.name.toLowerCase());
      const matchLookingFor = match.collaborationPreference?.lookingForSkills.map(s => s.toLowerCase()) || [];
      const matchInterests = match.collaborationPreference?.projectInterests.map(i => i.toLowerCase()) || [];
      const matchTopics = match.userTopics.map(ut => ut.topic.name.toLowerCase());
      const matchDomains = match.userDomains.map(ud => ud.domain.name.toLowerCase());

      // Complementary: I have what they want
      const complementaryForThem = matchLookingFor.filter(s => mySkills.includes(s));
      score += complementaryForThem.length * 2;
      
      // Complementary: They have what I want
      const complementaryForMe = matchSkills.filter(s => myLookingFor.includes(s));
      score += complementaryForMe.length * 2;
      
      // Overlap: Shared project interests
      const sharedInterests = matchInterests.filter(i => myInterests.includes(i));
      score += sharedInterests.length;
      
      // Overlap: Shared skills (minor bonus)
      const sharedSkills = matchSkills.filter(s => mySkills.includes(s));
      score += sharedSkills.length * 0.5;

      // Overlap: Shared Topics
      const sharedTopics = matchTopics.filter(t => myTopics.includes(t));
      score += sharedTopics.length * 1.5;

      // Overlap: Shared Domains
      const sharedDomains = matchDomains.filter(d => myDomains.includes(d));
      score += sharedDomains.length * 1.5;

      // We attach the calculated shared criteria to send to frontend natively
      const matchData = {
        sharedSkills: currentUserFull.userSkills.filter(us => sharedSkills.includes(us.skill.name.toLowerCase())).map(us => us.skill.name),
        sharedTopics: currentUserFull.userTopics.filter(ut => sharedTopics.includes(ut.topic.name.toLowerCase())).map(ut => ut.topic.name),
        sharedDomains: currentUserFull.userDomains.filter(ud => sharedDomains.includes(ud.domain.name.toLowerCase())).map(ud => ud.domain.name),
        complementarySkills: match.userSkills.filter(us => complementaryForMe.includes(us.skill.name.toLowerCase())).map(us => us.skill.name)
      };

      return { ...match, score, matchData };
    });

    // Sort by score descending
    scoredMatches.sort((a, b) => b.score - a.score);

    // Apply pagination
    const paginatedMatches = scoredMatches.slice(skip, skip + take);

    // Generate explanations concurrently, but limit it and track if AI fails
    const recommendations = paginatedMatches.map(matchedUser => ({
      id: matchedUser.id,
      name: matchedUser.name,
      profile: matchedUser.profile,
      skills: matchedUser.userSkills.map(us => us.skill.name),
      matchScore: matchedUser.score,
      matchData: matchedUser.matchData
    }));
    let aiAvailable = true;

    res.status(200).json({
      success: true,
      data: recommendations,
      aiAvailable,
      page: parseInt(page),
      totalPages: Math.ceil(scoredMatches.length / take)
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

    const [currentUserFull, matchedUser] = await Promise.all([
      prisma.user.findUnique({
        where: { id: currentUserId },
        include: {
          userSkills: { include: { skill: true } },
          collaborationPreference: true,
          userTopics: { include: { topic: true } },
          userDomains: { include: { domain: true } }
        }
      }),
      prisma.user.findUnique({
        where: { id: matchedUserId },
        include: {
          userSkills: { include: { skill: true } },
          collaborationPreference: true,
          userTopics: { include: { topic: true } },
          userDomains: { include: { domain: true } },
          profile: true
        }
      })
    ]);

    if (!currentUserFull || !matchedUser) return res.status(404).json({ success: false, message: 'User not found' });

    const { text: explanation, success } = await generateMatchExplanation(currentUserFull, matchedUser);
    
    res.status(200).json({ success, explanation });
  } catch (err) {
    console.error('Explanation Error:', err);
    res.status(500).json({ success: false, explanation: 'These developers share complementary technical skills or project interests that align for potential collaboration.' });
  }
};
export const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.params;
    const senderId = req.user.id;

    if (senderId === receiverId) return res.status(400).json({ success: false, message: 'Cannot request yourself' });

    const existing = await prisma.collaborationRequest.findUnique({
      where: { senderId_receiverId: { senderId, receiverId } }
    });

    if (existing) return res.status(400).json({ success: false, message: 'Request already sent' });

    const reverseExisting = await prisma.collaborationRequest.findUnique({
      where: { senderId_receiverId: { senderId: receiverId, receiverId: senderId } }
    });

    if (reverseExisting) return res.status(400).json({ success: false, message: 'User already requested you' });

    const request = await prisma.collaborationRequest.create({
      data: { senderId, receiverId }
    });

    await createNotification({
      userId: receiverId,
      type: 'COLLABORATION_REQUEST',
      title: 'New Collaboration Request',
      message: `${req.user.name || 'Someone'} sent you a collaboration request.`,
      link: '/matching'
    });

    res.status(201).json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const request = await prisma.collaborationRequest.findUnique({ where: { id: requestId } });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.receiverId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const updated = await prisma.collaborationRequest.update({
      where: { id: requestId },
      data: { status: 'ACCEPTED' }
    });

    await createNotification({
      userId: request.senderId,
      type: 'COLLABORATION_ACCEPTED',
      title: 'Collaboration Accepted',
      message: `${req.user.name || 'Someone'} accepted your collaboration request.`,
      link: `/collaborations/${requestId}`
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    
    const request = await prisma.collaborationRequest.findUnique({ where: { id: requestId } });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.receiverId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const updated = await prisma.collaborationRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' }
    });

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getIncomingRequests = async (req, res) => {
  try {
    const requests = await prisma.collaborationRequest.findMany({
      where: { receiverId: req.user.id, status: 'PENDING' },
      include: {
        sender: { select: { id: true, name: true, profile: { select: { targetRole: true, profilePicture: true } } } }
      }
    });
    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getOutgoingRequests = async (req, res) => {
  try {
    const requests = await prisma.collaborationRequest.findMany({
      where: { senderId: req.user.id },
      include: {
        receiver: { select: { id: true, name: true, profile: { select: { targetRole: true, profilePicture: true } } } }
      }
    });
    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getAcceptedRequests = async (req, res) => {
  try {
    const requests = await prisma.collaborationRequest.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id }
        ]
      },
      include: {
        sender: { select: { id: true, name: true, email: true, profile: { select: { targetRole: true, profilePicture: true } } } },
        receiver: { select: { id: true, name: true, email: true, profile: { select: { targetRole: true, profilePicture: true } } } }
      }
    });
    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getWorkspace = async (req, res) => {
  try {
    const { id } = req.params;
    const workspace = await prisma.collaborationRequest.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, name: true, profile: { select: { targetRole: true, profilePicture: true } }, userSkills: { include: { skill: true } } } },
        receiver: { select: { id: true, name: true, profile: { select: { targetRole: true, profilePicture: true } }, userSkills: { include: { skill: true } } } }, tasks: { select: { id: true, status: true } }
      }
    });
    
    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Collaboration not accepted' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.status(200).json({ success: true, data: workspace });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
