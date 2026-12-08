import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;
let model = null;

// gemini-1.5-flash, the name this file used to hard-code, has been shut down.
// gemini-3.8-flash is the default here. The Gemini API docs
// (ai.google.dev/gemini-api/docs/models, checked 2026-12-08) list 3.8 Flash as a
// previous-generation Flash model and carry a Gemini 4 generation above it
// (gemini-4-carbon, gemini-4-neon, gemini-4-hydrogen). Moving to one of those
// changes cost and answer quality, so it is a choice to make on purpose, and
// VITE_GEMINI_MODEL takes any name the docs list without touching the code.
export const MODEL_NAME = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.8-flash';

export const initGemini = (apiKey) => {
  if (!apiKey) return false;
  try {
    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: MODEL_NAME });
    localStorage.setItem('geminiApiKey', apiKey);
    return true;
  } catch (error) {
    console.error("Failed to init Gemini:", error);
    return false;
  }
};

const ENV_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const savedKey = localStorage.getItem('geminiApiKey') || ENV_API_KEY;

if (savedKey) {
  initGemini(savedKey);
}

// Pass language ('ar' or 'en')
export const buildSentence = async (wordsArray, language = 'en') => {
  if (!model || wordsArray.length === 0) return null;

  try {
    const langInstruction = language === 'ar' 
      ? 'Output ONLY in natural Arabic. Create a grammatically correct Arabic sentence.' 
      : 'Output ONLY in natural English. Create a grammatically correct English sentence.';

    const prompt = `You are a professional sign language translator. 
    I will give you an array of disconnected words translated from sign language. 
    Your job is to convert them into a single, natural, grammatically correct sentence.
    Do not add extra context, just form the most logical sentence out of these words.
    ${langInstruction}
    
    Words: ${JSON.stringify(wordsArray)}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    return text.trim();
  } catch (error) {
    console.error("Error generating sentence:", error);
    return null;
  }
};
