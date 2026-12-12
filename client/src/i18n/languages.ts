export const LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam' },
] as const;

export type LangCode = (typeof LANGUAGES)[number]['code'];

/** One UI string in every supported language. TypeScript enforces that none is missing. */
export type Translation = Record<LangCode, string>;

/** A group of translated strings, keyed like 'nav.dashboard'. */
export type TranslationTable = Record<string, Translation>;

export const DEFAULT_LANG: LangCode = 'en';

export function isLangCode(value: unknown): value is LangCode {
  return LANGUAGES.some((l) => l.code === value);
}
