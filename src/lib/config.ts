// Configuration loader conforming to BEEKNOEE_AI_CONFIG.md

import { z } from 'zod';

const aiConfigSchema = z.object({
  provider: z.string().default('beeknoee'),
  model: z.string().default('gemini-2.5-flash-lite'),
  apiKey: z.string().default(''),
  baseUrl: z.string().default('https://platform.beeknoee.com/api/v1'),
  visionModel: z.string().default('google/gemini-2.5-flash-lite'),
  timeout: z.coerce.number().default(120000),
});

export type AIConfigSettings = z.infer<typeof aiConfigSchema>;

export function getAIConfig(): AIConfigSettings {
  const apiKey =
    process.env.BEE_API_KEY ||
    process.env.BEEKNOEE_API_KEY ||
    process.env.GEMINI_API_KEY ||
    '';

  const baseUrl =
    process.env.BEE_BASE_URL ||
    process.env.BEEKNOEE_BASE_URL ||
    'https://platform.beeknoee.com/api/v1';

  const model = process.env.AI_MODEL || 'gemini-2.5-flash-lite';
  const visionModel = process.env.VISION_MODEL || 'google/gemini-2.5-flash-lite';
  const timeout = parseInt(process.env.AI_TIMEOUT || '120000', 10);

  return aiConfigSchema.parse({
    provider: 'beeknoee',
    apiKey,
    baseUrl,
    model,
    visionModel,
    timeout,
  });
}
