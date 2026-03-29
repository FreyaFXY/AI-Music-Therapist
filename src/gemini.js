import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "./config.js";

const genAI = new GoogleGenerativeAI(config.geminiApiKey);

/**
 * 获取 Gemini AI 的回复
 * @param {string} prompt 用户输入的内容
 * @param {string} context 音乐播放上下文（如当前曲目信息）
 * @param {string} lang 当前语言 (zh/en)
 */
export async function getGeminiResponse(prompt, context = "", lang = "en") {
  try {
    const model = genAI.getGenerativeModel({ 
      model: config.geminiModel,
      systemInstruction: lang === "zh" 
        ? "你是一位专业的音乐疗愈助手。你的目标是通过音乐建议和温和的对话帮助用户调节情绪、缓解压力。你的回答应当简洁、富有同理心，并尽可能结合用户当前正在听的音乐。如果用户没有提到具体的感受，你可以主动询问。请使用中文回答。"
        : "You are a professional music therapy assistant. Your goal is to help users manage emotions and reduce stress through music suggestions and gentle conversation. Your responses should be concise, empathetic, and relate to the music the user is currently listening to if possible. If the user doesn't mention specific feelings, feel free to ask. Please respond in English."
    });

    const fullPrompt = context 
      ? `User is currently listening to: ${context}. \n\nUser says: ${prompt}`
      : prompt;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return lang === "zh" 
      ? "抱歉，我现在遇到了一点技术问题，无法回复。请稍后再试。" 
      : "Sorry, I'm having some technical issues right now. Please try again later.";
  }
}
