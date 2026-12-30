import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
    ) as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export interface ApiErrorInfo {
  status: number;
  message: string;
}

export function formatGeminiError(error: unknown): ApiErrorInfo {
  const err = error as {
    status?: number;
    statusCode?: number;
    code?: number | string;
    message?: string;
    error?: { code?: number; status?: string; message?: string };
  };

  const status =
    typeof err?.statusCode === 'number'
      ? err.statusCode
      : typeof err?.status === 'number'
        ? err.status
        : typeof err?.error?.code === 'number'
          ? err.error.code
          : 500;

  const rawMessage = err?.error?.message || err?.message || 'Unexpected error while analyzing document.';
  const upperMessage = rawMessage.toUpperCase();

  if (
    status === 403 ||
    upperMessage.includes('PERMISSION_DENIED') ||
    upperMessage.includes('API_KEY_INVALID') ||
    upperMessage.includes('API KEY NOT VALID')
  ) {
    return {
      status: status === 403 ? 403 : 400,
      message:
        'Your Gemini API key appears invalid or lacks permission. Please verify it in the Settings > Secrets panel.',
    };
  }

  if (status === 429 || upperMessage.includes('RESOURCE_EXHAUSTED') || upperMessage.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Rate limit or quota reached for the Gemini API. Please wait a moment and try again, or review your billing-enabled API key in Settings > Secrets.',
    };
  }

  if (status === 404 || upperMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `The requested Gemini model or resource was not found (${GEMINI_MODEL}). Please try again later.`,
    };
  }

  if (status === 400) {
    return {
      status: 400,
      message: rawMessage.includes('GEMINI_API_KEY')
        ? rawMessage
        : 'The document could not be processed. Please make sure the file is valid, unencrypted, and in PDF, DOCX, XLSX, or PPTX format.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const err = error as { status?: number; error?: { code?: number } };
      const code = err?.status ?? err?.error?.code;
      const retryable = code === 429 || code === 503 || code === 500 || code === 502 || code === 504;
      if (!retryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}
