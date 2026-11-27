export interface ServerIntegrationStatus {
  airQualityProvider: string;
  openAqConfigured: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
}

export function getServerEnv() {
  return {
    airQualityProvider: process.env.AIR_QUALITY_PROVIDER?.trim() || 'open-meteo',
    openAqApiKey: process.env.OPENAQ_API_KEY?.trim() || '',
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview',
  };
}

export function getIntegrationStatus(): ServerIntegrationStatus {
  const env = getServerEnv();
  return {
    airQualityProvider: env.airQualityProvider,
    openAqConfigured: env.openAqApiKey.length > 0,
    geminiConfigured: env.geminiApiKey.length > 0,
    geminiModel: env.geminiModel,
  };
}
