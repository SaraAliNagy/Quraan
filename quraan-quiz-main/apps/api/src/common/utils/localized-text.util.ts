export type LocalizedTextValue = {
  ar: string;
  en: string;
};

export const normalizeComparableText = (value: string): string => {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
};

export const normalizeLocalizedText = (
  value: LocalizedTextValue,
): LocalizedTextValue => {
  return {
    ar: value.ar.trim(),
    en: value.en.trim(),
  };
};
