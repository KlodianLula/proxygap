import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';
import { sanitizeErrorMessage } from '../config/env.js';

export interface LlmProvider {
  readonly isConfigured: boolean;
  generateJson<T>(prompt: string, schema: z.ZodType<T>): Promise<T>;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /\b(429|503|502|504|timeout|aborted|ECONNRESET|ETIMEDOUT|rate.?limit)\b/i.test(msg);
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

export class GeminiLlmProvider implements LlmProvider {
  private readonly ai: GoogleGenAI | null;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(options: { apiKey: string; model: string; timeoutMs?: number }) {
    this.apiKey = options.apiKey.trim();
    this.model = options.model;
    this.timeoutMs = options.timeoutMs ?? 10000;
    this.ai = this.apiKey.length > 0 ? new GoogleGenAI({ apiKey: this.apiKey }) : null;
  }

  get isConfigured(): boolean {
    return this.ai !== null;
  }

  async generateJson<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
    if (!this.ai) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    let lastError: unknown;
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('Gemini request timeout')), this.timeoutMs);

      try {
        const response = await this.ai.models.generateContent({
          model: this.model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.3,
            abortSignal: controller.signal,
          },
        });

        const text = response.text;
        if (!text) {
          throw new Error('Gemini returned empty response text');
        }

        const parsedJson = JSON.parse(stripJsonFences(text)) as unknown;
        return schema.parse(parsedJson);
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts && isTransientError(err)) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        break;
      } finally {
        clearTimeout(timer);
      }
    }

    throw new Error(sanitizeErrorMessage(lastError, this.apiKey));
  }
}
