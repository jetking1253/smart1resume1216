import { z } from 'zod';
import type { ResumeData } from '../types';
import { LegacyResumeDataSchema } from '../schemas/resumeWorkspace';
import { createMockResumeParser } from './mockResumeParser';
import { createOpenAiResumeParser } from './openAiResumeParser';

export const ParseResumeInputSchema = z
  .object({
    text: z.string().optional(),
    imageDataUrl: z.string().optional(),
  })
  .strict()
  .transform((input) => ({
    text: input.text?.trim() || '',
    imageDataUrl: input.imageDataUrl || '',
  }))
  .refine((input) => Boolean(input.text || input.imageDataUrl), {
    message: '请提供简历文本或简历图片。',
  });

export type ParseResumeInput = z.infer<typeof ParseResumeInputSchema>;
export type ResumeParserName = 'mock' | 'openai';
export type ResumeParserMode = 'auto' | ResumeParserName;

export interface ParseResumeResult {
  resumeData: ResumeData;
  parser: ResumeParserName;
}

export interface ResumeParser {
  readonly name: ResumeParserName;
  parse(input: unknown): Promise<ParseResumeResult>;
}

export interface ResumeParserOptions {
  mode?: string;
  openAiApiKey?: string;
  openAiModel?: string;
}

export class ResumeParserError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ResumeParserError';
    this.statusCode = statusCode;
  }
}

export const validateResumeData = (value: unknown): ResumeData => LegacyResumeDataSchema.parse(value);

const normalizeMode = (mode: string | undefined): ResumeParserMode => {
  if (mode === 'mock' || mode === 'openai' || mode === 'auto') return mode;
  return 'auto';
};

const hasUsableApiKey = (apiKey: string | undefined) =>
  Boolean(apiKey && apiKey.trim() && apiKey !== 'your_openai_api_key_here');

export const createResumeParser = (options: ResumeParserOptions): ResumeParser => {
  const mode = normalizeMode(options.mode);

  if (mode === 'mock') return createMockResumeParser();

  if (mode === 'openai') {
    if (!hasUsableApiKey(options.openAiApiKey)) {
      throw new ResumeParserError('缺少 OPENAI_API_KEY，请在 .env.local 中配置，或设置 RESUME_PARSER_MODE=mock。', 500);
    }

    return createOpenAiResumeParser({
      apiKey: options.openAiApiKey || '',
      model: options.openAiModel || 'gpt-4.1-mini',
    });
  }

  if (hasUsableApiKey(options.openAiApiKey)) {
    return createOpenAiResumeParser({
      apiKey: options.openAiApiKey || '',
      model: options.openAiModel || 'gpt-4.1-mini',
    });
  }

  return createMockResumeParser();
};
