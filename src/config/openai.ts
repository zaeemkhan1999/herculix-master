// OpenAI API Configuration
// In React Native/Expo, environment variables need to be prefixed with EXPO_PUBLIC_
// and accessed directly (not through process.env in some cases)

export const OPENAI_CONFIG = {
  API_KEY: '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',
  MODEL: 'gpt-3.5-turbo',
  MAX_TOKENS: 600,
  TEMPERATURE: 0.7,
  TIMEOUT_MS: 30000
};

// Validate API key
export function validateApiKey(): boolean {
  return OPENAI_CONFIG.API_KEY && OPENAI_CONFIG.API_KEY.length > 0;
}