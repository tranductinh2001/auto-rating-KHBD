// AI Models Configuration based on BEEKNOEE_AI_CONFIG.md

export interface AIModelConfig {
  id: string;
  displayName: string;
  provider: string;
  inputPrice: number;
  outputPrice: number;
  unit: string;
  isActive: boolean;
  sortOrder: number;
}

export const AI_MODELS: AIModelConfig[] = [
  {
    id: 'gemini-2.5-flash-lite',
    displayName: 'Gemini 2.5 Flash Lite (Mặc định)',
    provider: 'Gemini',
    inputPrice: 0.1,
    outputPrice: 0.4,
    unit: 'USD / 1M Tokens',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'google/gemini-2.5-flash-lite',
    displayName: 'Google Gemini 2.5 Flash Lite',
    provider: 'Google',
    inputPrice: 0.1,
    outputPrice: 0.4,
    unit: 'USD / 1M Tokens',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'gemini-3.1-flash-lite',
    displayName: 'Gemini 3.1 Flash Lite (Hiệu năng cao)',
    provider: 'Gemini',
    inputPrice: 0.25,
    outputPrice: 1.5,
    unit: 'USD / 1M Tokens',
    isActive: true,
    sortOrder: 3,
  },
];

export function getActiveModels(): AIModelConfig[] {
  return AI_MODELS.filter((m) => m.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getDefaultModel(): AIModelConfig {
  return getActiveModels()[0];
}
