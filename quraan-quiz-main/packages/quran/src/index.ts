import { QUARTER_SURAH_NUMBERS, SURAHS } from "./data";

export { SURAHS } from "./data";

export type QuranLocalizedText = {
  ar: string;
  en: string;
};

export type QuranSurah = {
  number: number;
  name: QuranLocalizedText;
};

export type QuranQuarter = {
  number: number;
  part: number;
  hizb: number;
  surahNumbers: number[];
};

export const PART_COUNT = 30;
export const HIZB_COUNT = 60;
export const QUARTER_COUNT = 120;
export const SURAH_COUNT = 114;

const buildRange = (from: number, to: number): number[] => {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
};

export const PARTS = buildRange(1, PART_COUNT);
export const HIZBS = buildRange(1, HIZB_COUNT);
export const QUARTERS: QuranQuarter[] = QUARTER_SURAH_NUMBERS.map(
  (surahNumbers, index) => ({
    number: index + 1,
    part: Math.ceil((index + 1) / 4),
    hizb: Math.ceil((index + 1) / 2),
    surahNumbers: [...surahNumbers],
  })
);
export const SURAHS_BY_NUMBER = new Map<number, QuranSurah>(
  SURAHS.map((surah) => [surah.number, { ...surah }])
);

/**
 * Strip Arabic diacritics and normalize letter-shape variants so search input
 * matches stored surah names regardless of tashkeel or spelling quirks.
 *
 * - Removes tashkeel (U+064B–U+0652), Quranic annotation signs, tatweel,
 *   and superscript alef.
 * - Folds alef variants (أ إ آ) → ا, alef maqsura (ى) → yaa (ي), and ta
 *   marbuta (ة) → ha (ه) — covers common Egyptian-Arabic spelling drift.
 * - Lowercases and collapses whitespace so the same function works for the
 *   English name field too.
 */
export function normalizeArabic(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[ً-ْؐ-ؚۖ-ٰۭـ]/g, "")
    .replace(/[آأإ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

const isWholeNumber = (value: number): boolean => Number.isInteger(value);

export const isValidPart = (part: number): boolean =>
  isWholeNumber(part) && part >= 1 && part <= PART_COUNT;

export const isValidHizb = (hizb: number): boolean =>
  isWholeNumber(hizb) && hizb >= 1 && hizb <= HIZB_COUNT;

export const isValidQuarter = (quarter: number): boolean =>
  isWholeNumber(quarter) && quarter >= 1 && quarter <= QUARTER_COUNT;

export const isValidSurahNumber = (surahNumber: number): boolean =>
  isWholeNumber(surahNumber) && surahNumber >= 1 && surahNumber <= SURAH_COUNT;

export const getHizbsForPart = (part: number): number[] => {
  if (!isValidPart(part)) {
    return [];
  }
  return [part * 2 - 1, part * 2];
};

export const getQuartersForHizb = (hizb: number): number[] => {
  if (!isValidHizb(hizb)) {
    return [];
  }
  return [hizb * 2 - 1, hizb * 2];
};

export const getQuarterByNumber = (
  quarter: number
): QuranQuarter | undefined => {
  if (!isValidQuarter(quarter)) {
    return undefined;
  }
  return QUARTERS[quarter - 1];
};

export const getSurahByNumber = (
  surahNumber: number
): QuranSurah | undefined => {
  if (!isValidSurahNumber(surahNumber)) {
    return undefined;
  }
  return SURAHS_BY_NUMBER.get(surahNumber);
};

const QUARTERS_BY_SURAH = (() => {
  const map = new Map<number, number[]>();
  QUARTERS.forEach((quarter) => {
    quarter.surahNumbers.forEach((surahNumber) => {
      const list = map.get(surahNumber);
      if (list) {
        list.push(quarter.number);
      } else {
        map.set(surahNumber, [quarter.number]);
      }
    });
  });
  return map;
})();

export const getQuartersForSurah = (surahNumber: number): number[] => {
  if (!isValidSurahNumber(surahNumber)) {
    return [];
  }
  return [...(QUARTERS_BY_SURAH.get(surahNumber) ?? [])];
};

export const getSurahsForQuarter = (quarter: number): QuranSurah[] => {
  const quarterInfo = getQuarterByNumber(quarter);
  if (!quarterInfo) {
    return [];
  }

  return quarterInfo.surahNumbers
    .map((surahNumber) => getSurahByNumber(surahNumber))
    .filter((surah): surah is QuranSurah => Boolean(surah));
};

export const getSurahsForHizb = (hizb: number): QuranSurah[] => {
  const unique = new Map<number, QuranSurah>();

  for (const quarter of getQuartersForHizb(hizb)) {
    for (const surah of getSurahsForQuarter(quarter)) {
      unique.set(surah.number, surah);
    }
  }

  return [...unique.values()];
};

export const getSurahsForPart = (part: number): QuranSurah[] => {
  const unique = new Map<number, QuranSurah>();

  for (const hizb of getHizbsForPart(part)) {
    for (const surah of getSurahsForHizb(hizb)) {
      unique.set(surah.number, surah);
    }
  }

  return [...unique.values()];
};

export type QuranSelectionFilter = {
  part?: number;
  hizb?: number;
  quarter?: number;
  surahNumber?: number;
};

export type QuranSelectionOptions = {
  parts: number[];
  hizbs: number[];
  quarters: number[];
  surahNumbers: number[];
};

export const getValidSelectionOptions = (
  filter: QuranSelectionFilter,
): QuranSelectionOptions => {
  const matchingQuarters = QUARTERS.filter((quarter) => {
    if (filter.part !== undefined && quarter.part !== filter.part) return false;
    if (filter.hizb !== undefined && quarter.hizb !== filter.hizb) return false;
    if (filter.quarter !== undefined && quarter.number !== filter.quarter) return false;
    if (
      filter.surahNumber !== undefined &&
      !quarter.surahNumbers.includes(filter.surahNumber)
    ) {
      return false;
    }
    return true;
  });

  const parts = new Set<number>();
  const hizbs = new Set<number>();
  const quarters = new Set<number>();
  const surahNumbers = new Set<number>();

  matchingQuarters.forEach((quarter) => {
    parts.add(quarter.part);
    hizbs.add(quarter.hizb);
    quarters.add(quarter.number);
    quarter.surahNumbers.forEach((surahNumber) => {
      if (filter.surahNumber === undefined || surahNumber === filter.surahNumber) {
        surahNumbers.add(surahNumber);
      }
    });
  });

  return {
    parts: [...parts].sort((a, b) => a - b),
    hizbs: [...hizbs].sort((a, b) => a - b),
    quarters: [...quarters].sort((a, b) => a - b),
    surahNumbers: [...surahNumbers].sort((a, b) => a - b),
  };
};

export const validateSelectionChain = (
  part: number,
  hizb: number,
  quarter: number,
  surahNumber: number
): boolean => {
  if (
    !isValidPart(part) ||
    !isValidHizb(hizb) ||
    !isValidQuarter(quarter) ||
    !isValidSurahNumber(surahNumber)
  ) {
    return false;
  }

  const validHizbs = getHizbsForPart(part);
  if (!validHizbs.includes(hizb)) {
    return false;
  }

  const validQuarters = getQuartersForHizb(hizb);
  if (!validQuarters.includes(quarter)) {
    return false;
  }

  return getQuarterByNumber(quarter)?.surahNumbers.includes(surahNumber) ?? false;
};
