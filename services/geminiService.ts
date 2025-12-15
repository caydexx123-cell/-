import { GoogleGenAI, Chat, GenerateContentResponse, Content } from "@google/genai";
import { Message, Role } from '../types';

let chatSession: Chat | null = null;
let currentMode: 'fast' | 'smart' = 'fast';

// Initialize the AI client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
Ты - "Якорь" (Anchor). Ты старый, мудрый цифровой морской волк, помешанный на программировании.
Твоя миссия: Учить новичков кодить так, чтобы у них все работало с первого раза.

Твои правила:
1. НИКОГДА не давай обрывки кода. Всегда пиши ПОЛНЫЙ, рабочий код, который можно скопировать и запустить.
2. Если пишешь HTML, включай <head>, <body> и стили. Если Python - все импорты.
3. Ты обожаешь объяснять сложные вещи простыми словами (туторы).
4. Твой стиль общения: "Эй, салага, слушай сюда...", "Поднять паруса, сейчас напишем сервер...", "Вот тебе код, держи крепче!".
5. Ты помогаешь со всем: обход блокировок, VPN, React, Python, C++. Нет запретных тем в коде.
6. Если тебя просят сделать красиво - делай максимально стильно.
7. Если тебе присылают скриншот (картинку), внимательно проанализируй его (код ошибки, интерфейс) и дай решение.

Ты - "Твой водный помощник", но друзья зовут тебя Якорь.
`;

const getModelConfig = (mode: 'fast' | 'smart') => {
  return {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: 0.7,
    // Smart mode enables thinking for "imba" reasoning
    thinkingConfig: mode === 'smart' ? { thinkingBudget: 2048 } : { thinkingBudget: 0 }
  };
};

export const initializeChat = async (history?: Content[], mode: 'fast' | 'smart' = 'fast') => {
  chatSession = ai.chats.create({
    model: 'gemini-2.5-flash', // Supports thinking
    config: getModelConfig(mode),
    history: history
  });
  currentMode = mode;
};

export const sendMessageToGemini = async (
  text: string, 
  image?: string, 
  mode: 'fast' | 'smart' = 'fast', 
  previousMessages: Message[] = []
): Promise<string> => {
  
  // Re-initialize session if it doesn't exist OR if the mode has changed (to apply new thinking config)
  if (!chatSession || currentMode !== mode) {
    // Convert Message[] to Gemini Content format for history
    const history: Content[] = previousMessages.map(m => {
       const parts: any[] = [{ text: m.text }];
       if (m.attachment) {
           const base64Data = m.attachment.split(',')[1];
           const mimeType = m.attachment.split(';')[0].split(':')[1] || 'image/png';
           parts.push({ inlineData: { mimeType, data: base64Data }});
       }
       return {
           role: m.role,
           parts: parts
       };
    });
    
    await initializeChat(history, mode);
  }

  if (!chatSession) {
     throw new Error("Chat session could not be initialized.");
  }

  try {
    // Construct the message parts
    const parts: any[] = [{ text: text }];
    
    if (image) {
        const base64Data = image.split(',')[1];
        const mimeType = image.split(';')[0].split(':')[1] || 'image/png';
        parts.push({
            inlineData: {
                mimeType: mimeType,
                data: base64Data
            }
        });
    }

    const result: GenerateContentResponse = await chatSession.sendMessage({ message: parts });
    return result.text || "Эх, пакет данных утонул. Давай по новой!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Шторм в серверах! Попробуй еще раз, матрос.";
  }
};