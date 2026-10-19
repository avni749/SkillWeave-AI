import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: 'hello',
    });
  } catch (err) {
    console.log('err.status:', err.status);
    console.log('err.code:', err.code);
    console.log('err.message:', err.message);
  }
}
test();
