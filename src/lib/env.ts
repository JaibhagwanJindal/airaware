export interface ServerIntegrationStatus {
  airQualityProvider: string;
  openAqConfigured: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
  supabaseConfigured: boolean;
  supabaseServerWriteConfigured: boolean;
}

export function getServerEnv() {
  return {
    airQualityProvider: process.env.AIR_QUALITY_PROVIDER?.trim() || 'open-meteo',
    openAqApiKey: process.env.OPENAQ_API_KEY?.trim() || '',
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '',
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
  };
}

export function getIntegrationStatus(): ServerIntegrationStatus {
  const env = getServerEnv();
  return {
    airQualityProvider: env.airQualityProvider,
    openAqConfigured: env.openAqApiKey.length > 0,
    geminiConfigured: env.geminiApiKey.length > 0,
    geminiModel: env.geminiModel,
    supabaseConfigured: env.supabaseUrl.length > 0 && env.supabaseAnonKey.length > 0,
    supabaseServerWriteConfigured:
      env.supabaseUrl.length > 0 && env.supabaseServiceRoleKey.length > 0,
  };
}
