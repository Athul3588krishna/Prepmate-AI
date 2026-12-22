import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';

let genAIInstance = null;

export function isGeminiConfigured() {
  return Boolean(
    env.geminiApiKey &&
      env.geminiApiKey !== 'your_google_gemini_api_key_here' &&
      env.geminiApiKey.trim().length > 10
  );
}

function getClient() {
  if (!isGeminiConfigured()) return null;
  if (!genAIInstance) {
    genAIInstance = new GoogleGenerativeAI(env.geminiApiKey);
  }
  return genAIInstance;
}

/**
 * Generates text or JSON from Google Gemini. Returns null if not configured or on API failure,
 * allowing callers to invoke deterministic, transparent fallbacks.
 */
export async function generateWithGemini({ systemInstruction, prompt, jsonMode = false, temperature = 0.4 }) {
  const client = getClient();
  if (!client) return null;

  try {
    const model = client.getGenerativeModel({
      model: env.geminiModel,
      systemInstruction,
      generationConfig: {
        temperature,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    });

    const result = await model.generateContent(prompt);
    const text = result?.response?.text?.();
    return text ? text.trim() : null;
  } catch (error) {
    console.warn(`[Gemini] Fallback triggered due to API error: ${error.message}`);
    return null;
  }
}
