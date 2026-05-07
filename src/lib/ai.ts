import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const analyzeEmotion = async (text: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: `Analyze the following text for emotional content. Identify primary and secondary emotions, stress levels (0-100), and possible underlying causes. Use a supportive and empathetic tone.
    Text: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          primaryEmotion: { type: Type.STRING },
          secondaryEmotions: { type: Type.ARRAY, items: { type: Type.STRING } },
          stressScore: { type: Type.NUMBER },
          insights: { type: Type.STRING },
          recommendation: { type: Type.STRING }
        },
        required: ["primaryEmotion", "stressScore", "insights", "recommendation"]
      }
    }
  });
  return JSON.parse(response.text);
};

export const chatWithSupport = async (message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [...history, { role: 'user', parts: [{ text: message }] }],
    config: {
      systemInstruction: "You are MindMate, an empathetic AI mental health companion. Your goal is to provide continuous emotional support, use active listening, and offer evidence-based coping strategies (CBT, mindfulness). If a user indicates high risk of self-harm, gently provide information for emergency helplines and encourage professional help. Never replace a doctor, but be a supportive first step."
    }
  });

  return response.text;
};

export const generateRoutine = async (mood: string, goals: string[]) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: `Based on a user mood of "${mood}" and goals: ${goals.join(", ")}, generate a personalized daily routine. Include sleep schedule, relaxation activities, and study/work balance.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            routine: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  benefit: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });
    return JSON.parse(response.text);
  } catch (error: any) {
    console.error("AI Routine Generation Failed, using fallback:", error);
    
    // Fallback logic for presentations when API quota is hit
    const fallbackRoutines: Record<string, any[]> = {
      'Sad': [
        { time: '08:00 AM', activity: 'Gentle Stretching', benefit: 'Release physical tension' },
        { time: '12:00 PM', activity: 'Short Walk in Nature', benefit: 'Sunlight exposure for serotonin' },
        { time: '06:00 PM', activity: 'Journaling', benefit: 'Process emotions safely' },
        { time: '09:00 PM', activity: 'Gratitude List', benefit: 'Shift focus to small wins' }
      ],
      'Neutral': [
        { time: '07:30 AM', activity: 'Mindfulness Meditation', benefit: 'Set intention for the day' },
        { time: '01:00 PM', activity: 'Deep Work Session', benefit: 'Maximize cognitive focus' },
        { time: '05:00 PM', activity: 'Light Gym / Cardio', benefit: 'Boost endorphin levels' },
        { time: '10:00 PM', activity: 'Digital Detox', benefit: 'Improve sleep architecture' }
      ],
      'Great': [
        { time: '07:00 AM', activity: 'Intense Workout', benefit: 'Channel high energy' },
        { time: '11:00 AM', activity: 'Creative Project', benefit: 'Leverage positive mood' },
        { time: '04:00 PM', activity: 'Social Connection', benefit: 'Strengthen support network' },
        { time: '10:30 PM', activity: 'Reflection', benefit: 'Acknowledge achievements' }
      ]
    };

    const moodKey = Object.keys(fallbackRoutines).find(k => mood.includes(k)) || 'Neutral';
    return { 
      routine: fallbackRoutines[moodKey],
      isFallback: true 
    };
  }
};

export const generateQuickMoodInsight = async (mood: string, emoji: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [{ 
      role: 'user', 
      parts: [{ 
        text: `The user just logged their mood as "${mood}" ${emoji}. 
        Provide a very brief (max 15 words) personalized, empathetic, and encouraging insight or tip for their day.` 
      }] 
    }],
    config: {
      systemInstruction: "You are a warm, supportive digital twin. Be extremely concise but meaningful."
    }
  });
  return response.text;
};

export const generateEmotionalInsights = async (moodLogs: any[]) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [{ 
        role: 'user', 
        parts: [{ 
          text: `Analyze these mental health logs and provide a 2-sentence empathetic summary with one actionable recommendation. 
          Logs: ${JSON.stringify(moodLogs)}` 
        }] 
      }],
      config: {
        systemInstruction: "You are an expert mental health analyst. Be brief, clinical but warm, and highly personalized."
      }
    });
    return response.text;
  } catch (error) {
    console.error("Emotional Insights Generation Failed:", error);
    return "Your emotional patterns show resilience. Continue your current self-care routine and consider a brief mindfulness break today.";
  }
};

export const analyzeVoiceStress = async (audioBase64: string, mimeType: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              data: audioBase64,
              mimeType: mimeType
            }
          },
          {
            text: "Analyze this voice recording for emotional stress. Consider tone, pitch variance, and speaking speed. Return a stress score (0-100), detected mood, and specific vocal insights."
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          stressScore: { type: Type.NUMBER },
          mood: { type: Type.STRING },
          insights: { type: Type.STRING },
          vocalMarkers: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["stressScore", "mood", "insights"]
      }
    }
  });
  return JSON.parse(response.text);
};

export const reframeThought = async (negativeThought: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [{ role: 'user', parts: [{ text: `Act as a CBT therapist. Take this negative thought: "${negativeThought}" and reframe it into a more constructive, balanced, and positive perspective.` }] }],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          reframed: { type: Type.STRING },
          exercises: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });
  return JSON.parse(response.text);
};
