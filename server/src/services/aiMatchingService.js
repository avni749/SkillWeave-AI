import { GoogleGenAI } from '@google/genai';

const buildRealOverlapFallback = (currentUser, recommendedUser) => {
  const mySkills = new Set((currentUser.userSkills || []).map((us) => us.skill.name.toLowerCase()));
  const theirSkills = (recommendedUser.userSkills || []).map((us) => us.skill.name);
  const sharedSkills = theirSkills.filter((s) => mySkills.has(s.toLowerCase()));

  const myLookingFor = new Set(
    (currentUser.collaborationPreference?.lookingForSkills || []).map((s) => s.toLowerCase())
  );
  const complementary = theirSkills.filter((s) => myLookingFor.has(s.toLowerCase()));

  const myTopics = new Set((currentUser.userTopics || []).map((ut) => ut.topic.name.toLowerCase()));
  const sharedTopics = (recommendedUser.userTopics || [])
    .map((ut) => ut.topic.name)
    .filter((t) => myTopics.has(t.toLowerCase()));

  const parts = [];
  if (complementary.length > 0) {
    parts.push(`Brings ${complementary.slice(0, 3).join(', ')} which matches what you are looking for.`);
  }
  if (sharedSkills.length > 0) {
    parts.push(`Shares experience in ${sharedSkills.slice(0, 3).join(', ')}.`);
  }
  if (sharedTopics.length > 0) {
    parts.push(`Interested in ${sharedTopics.slice(0, 2).join(', ')}.`);
  }

  return parts.length > 0
    ? parts.join(' ')
    : 'No shared skills or project interests found yet.';
};

export const generateMatchExplanation = async (currentUser, recommendedUser) => {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_actual_gemini_api_key_here') {
      return { text: buildRealOverlapFallback(currentUser, recommendedUser), success: false };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Create summarized profiles for AI
    const userA = {
      skills: currentUser.userSkills?.map(us => us.skill.name) || [],
      goals: currentUser.collaborationPreference?.collaborationGoals || [],
      interests: currentUser.collaborationPreference?.projectInterests || [],
      topics: currentUser.userTopics?.map(ut => ut.topic.name) || [],
      domains: currentUser.userDomains?.map(ud => ud.domain.name) || []
    };

    const userB = {
      skills: recommendedUser.userSkills?.map(us => us.skill.name) || [],
      goals: recommendedUser.collaborationPreference?.collaborationGoals || [],
      interests: recommendedUser.collaborationPreference?.projectInterests || [],
      topics: recommendedUser.userTopics?.map(ut => ut.topic.name) || [],
      domains: recommendedUser.userDomains?.map(ud => ud.domain.name) || []
    };

    const prompt = `
      You are an AI developer matching assistant. Explain in 1-2 short sentences why these two developers might be a good fit to collaborate.
      Base it strictly on their skills, interests, topics, and domains. Do not invent any information. Do not mention personal characteristics.
      
      User 1:
      Skills: ${userA.skills.join(', ') || 'Various'}
      Goals: ${userA.goals.join(', ') || 'General collaboration'}
      Interests: ${userA.interests.join(', ') || 'Software projects'}
      Topics: ${userA.topics.join(', ') || 'None specified'}
      Domains: ${userA.domains.join(', ') || 'None specified'}
      
      User 2:
      Skills: ${userB.skills.join(', ') || 'Various'}
      Goals: ${userB.goals.join(', ') || 'General collaboration'}
      Interests: ${userB.interests.join(', ') || 'Software projects'}
      Topics: ${userB.topics.join(', ') || 'None specified'}
      Domains: ${userB.domains.join(', ') || 'None specified'}
      
      Return only the explanation text. No markdown or conversational filler.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        temperature: 0.5,
      }
    });

    return { text: response.text.trim(), success: true };
  } catch (error) {
    if (error.status === 'RESOURCE_EXHAUSTED' || error.status === 429) {
      console.warn('AI Matching Warning: Gemini quota exhausted.');
    } else {
      console.error('AI Matching Error:', error.message || error);
    }
    return {
      text: buildRealOverlapFallback(currentUser, recommendedUser),
      success: false,
    };
  }
};
