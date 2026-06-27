import OpenAI from "openai";

/**
 * The client speaks the OpenAI API, but works with any OpenAI-compatible
 * provider (Groq, Google Gemini, OpenRouter, Ollama, etc.). Set OPENAI_BASE_URL
 * to use a free provider instead of OpenAI's paid API.
 */
export const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      ...(process.env.OPENAI_BASE_URL ? { baseURL: process.env.OPENAI_BASE_URL } : {}),
    })
  : null;

export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

export const isAIEnabled = !!openai;
