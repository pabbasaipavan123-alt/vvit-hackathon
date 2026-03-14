import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const aiService = {
  async getEligibilityAdvice(failedCriteria: string[], language: 'en' | 'te' = 'en') {
    const model = ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `The user failed blood donation eligibility for the following reasons: ${failedCriteria.join(', ')}. 
      Explain in simple ${language === 'te' ? 'Telugu and English' : 'English'} why they cannot donate today.
      Provide 2-3 health tips to improve their health (like haemoglobin or weight) to become eligible sooner.
      Keep it encouraging and professional.`,
    });
    const response = await model;
    return response.text;
  },

  async predictDemand(recentRequests: any[]) {
    const model = ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Analyze these recent blood requests: ${JSON.stringify(recentRequests)}.
      Predict which blood type will be in highest demand in the next 48 hours.
      Return a short summary like: "High demand predicted: O+ — 3 requests pending".`,
    });
    const response = await model;
    return response.text;
  },

  async getRecoveryTips(profile: { age: number; weight: number; bloodType: string }) {
    const model = ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `A donor just donated blood. Profile: Age ${profile.age}, Weight ${profile.weight}kg, Blood Type ${profile.bloodType}.
      Provide 3 personalized post-donation recovery tips in simple English and Telugu.`,
    });
    const response = await model;
    return response.text;
  },

  async chat(message: string) {
    const model = ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: message,
      config: {
        systemInstruction: "You are BloodLink assistant. Answer questions about blood donation eligibility, process, and token rewards in both Telugu and English based on what language the user writes in. Keep answers under 3 sentences.",
      }
    });
    const response = await model;
    return response.text;
  }
};
