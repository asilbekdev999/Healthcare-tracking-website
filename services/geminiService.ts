import { GoogleGenAI, GenerateContentResponse, LiveServerMessage, Modality } from "@google/genai";
import { LanguageCode, SUPPORTED_LANGUAGES, UserProfile, Medication } from "../types";

const AI_MODEL_FLASH = 'gemini-2.5-flash';
const AI_MODEL_LIVE = 'gemini-2.5-flash-native-audio-preview-09-2025';

// Initialize the client. API_KEY is injected by the environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getLanguageName = (code: LanguageCode) => {
  return SUPPORTED_LANGUAGES.find(l => l.code === code)?.name || 'English';
};

/**
 * Text-based Chat / Symptom Checker
 */
export const checkSymptoms = async (symptoms: string, history: string[], language: LanguageCode): Promise<string> => {
  try {
    const langName = getLanguageName(language);
    const prompt = `
      You are Darmon AI, a helpful medical assistant.
      The user is describing symptoms: "${symptoms}".
      
      IMPORTANT: You MUST respond in ${langName} language.
      
      Based on this:
      1. Suggest potential causes (emphasize these are possibilities, not diagnoses).
      2. Suggest OTC (Over-the-Counter) remedies or home treatments if applicable.
      3. Clearly state if they should see a doctor immediately.
      
      Keep the tone empathetic but professional. Use Markdown for formatting.
      Previous Context: ${history.join('\n')}
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: prompt,
      config: {
        systemInstruction: `You are a medical assistant. Always include a disclaimer in ${langName}: 'I am an AI, not a doctor. Please consult a professional for medical advice.'`,
      }
    });

    return response.text || "I apologize, I couldn't generate a response at this time.";
  } catch (error) {
    console.error("Gemini Symptom Check Error:", error);
    return "I'm having trouble connecting to the medical database right now. Please try again.";
  }
};

/**
 * Drug Interaction Checker
 */
export const checkDrugInteractions = async (drugs: string[], language: LanguageCode): Promise<string> => {
  try {
    const langName = getLanguageName(language);
    const prompt = `
      Analyze the interactions between the following medications: ${drugs.join(', ')}.
      
      IMPORTANT: You MUST respond in ${langName} language.

      Format the response as a structured analysis:
      1. **Severity Rating**: (Low, Moderate, High, or None Known)
      2. **Interaction Details**: Explain how they interact.
      3. **Recommendation**: What should the patient do?
      
      Keep it concise and clear.
    `;

    const response = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: prompt,
    });

    return response.text || "No interaction data found.";
  } catch (error) {
    console.error("Interaction Check Error:", error);
    throw error;
  }
};

/**
 * Medical Document Analysis (Vision)
 */
export const analyzeMedicalDocument = async (base64Image: string, mimeType: string, language: LanguageCode): Promise<string> => {
  try {
    const langName = getLanguageName(language);
    const response = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType
            }
          },
          {
            text: `Analyze this medical document (lab result, prescription, or report). Explain it in simple, non-medical terms in ${langName} language. Highlight key findings, normal/abnormal ranges, and instructions.`
          }
        ]
      }
    });
    return response.text || "Could not analyze the document.";
  } catch (error) {
    console.error("Doc Analysis Error:", error);
    return "Failed to analyze the image. Please ensure it is a clear picture of a medical document.";
  }
};

/**
 * Audio Transcription
 */
export const transcribeAudio = async (base64Audio: string, mimeType: string, language: LanguageCode): Promise<string> => {
  try {
    const langName = getLanguageName(language);
    const response = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Audio,
              mimeType: mimeType
            }
          },
          {
            text: `Transcribe this audio exactly as spoken. The speaker is likely speaking in ${langName}, but detect the language automatically if different. Return ONLY the transcription text.`
          }
        ]
      }
    });
    return response.text?.trim() || "";
  } catch (error) {
    console.error("Transcription Error:", error);
    return "";
  }
};

/**
 * Generate Personal Health Advice & Schedule Optimization
 */
export const generateHealthAdvice = async (profile: UserProfile, medications: Medication[], language: LanguageCode): Promise<string> => {
  try {
    const langName = getLanguageName(language);
    const medList = medications.map(m => `${m.name} (${m.dosage}) at ${m.time}`).join(', ');
    
    const prompt = `
      You are Darmon AI, a personal health assistant.
      User Profile:
      - Name: ${profile.name}
      - Age: ${profile.age}
      - Conditions: ${profile.conditions}
      - Allergies: ${profile.allergies}
      - Medications: ${medList}

      IMPORTANT: You MUST respond in ${langName} language.

      Task:
      1. Create a brief, optimized daily health schedule (morning to night) incorporating their medications.
      2. Provide specific lifestyle or dietary advice based on their conditions (e.g., if diabetic, suggest food; if high blood pressure, suggest exercises).
      3. Check if any of their medications conflict with their stated allergies.

      Format nicely with Markdown. Keep it encouraging.
    `;

    const response = await ai.models.generateContent({
      model: AI_MODEL_FLASH,
      contents: prompt,
    });

    return response.text || "Could not generate health advice.";
  } catch (error) {
    console.error("Health Advice Error:", error);
    return "Service unavailable.";
  }
};

/**
 * Live API Connection Helper
 */
export const connectToLiveAPI = async (
  onOpen: () => void,
  onMessage: (audioData: string | null, text: string | null) => void,
  onClose: () => void,
  language: LanguageCode
) => {
  const langName = getLanguageName(language);
  const sessionPromise = ai.live.connect({
    model: AI_MODEL_LIVE,
    callbacks: {
      onopen: onOpen,
      onmessage: (message: LiveServerMessage) => {
        const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data || null;
        let transcription = null;
         if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
             transcription = message.serverContent?.modelTurn?.parts?.[0]?.text;
         }
        onMessage(audioData, transcription);
      },
      onclose: onClose,
      onerror: (err) => console.error("Live API Error:", err),
    },
    config: {
      responseModalities: [Modality.AUDIO],
      systemInstruction: `You are Darmon AI, a voice-based medical health companion. 
      IMPORTANT: You MUST speak and respond strictly in ${langName}. 
      Even if the user speaks another language, reply in ${langName}.
      Be brief, warm, and supportive. Ask clarifying questions about the user's health.`,
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
    },
  });
  return sessionPromise;
};