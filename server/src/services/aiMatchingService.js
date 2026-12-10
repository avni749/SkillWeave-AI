import { GoogleGenAI } from '@google/genai';

export const generateMatchExplanation = async (currentUser, recommendedUser) => {
  try {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_actual_gemini_api_key_here') {
      return { text: "Match found based on shared technical skills and project interests.", success: false };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    // Create summarized profiles for AI
    const userA = {
      skills: (currentUser.userSkills || []).map(us => us.skill?.name).filter(Boolean),
      goals: currentUser.collaborationPreference?.collaborationGoals || [],
      interests: currentUser.collaborationPreference?.projectInterests || [],
      topics: (currentUser.userTopics || []).map(ut => ut.topic?.name).filter(Boolean),
      domains: (currentUser.userDomains || []).map(ud => ud.domain?.name).filter(Boolean)
    };

    const userB = {
      skills: (recommendedUser.userSkills || []).map(us => us.skill?.name).filter(Boolean),
      goals: recommendedUser.collaborationPreference?.collaborationGoals || [],
      interests: recommendedUser.collaborationPreference?.projectInterests || [],
      topics: (recommendedUser.userTopics || []).map(ut => ut.topic?.name).filter(Boolean),
      domains: (recommendedUser.userDomains || []).map(ud => ud.domain?.name).filter(Boolean)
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
        abortSignal: AbortSignal.timeout(15000),
      }
    });

    return { text: response.text.trim(), success: true };
  } catch (error) {
    if (error.status === 'RESOURCE_EXHAUSTED' || error.status === 429) {
      console.warn('AI Matching Warning: Gemini quota exhausted.');
    } else {
      console.error('AI Matching Error:', error.message || error);
    }
    // Fallback if AI fails or times out
    return { 
      text: "These developers share complementary technical skills or project interests that align for potential collaboration.",
      success: false 
    };
  }
};
