export const LANGUAGE_HEADER = 'x-language';
export const DEFAULT_LANGUAGE = 'en' as const;
export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export type TranslationParams = Record<string, string | number>;
