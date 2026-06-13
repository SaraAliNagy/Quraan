import { IQuestion } from './interfaces/question.interface';

/**
 * Canonical CSV columns shared by the import template and export. A single
 * schema covers every format (yes/no, single- and multi-choice):
 *  - `category`   — Question Category name (English or Arabic, case-insensitive)
 *  - `part/hizb/quarter/surah` — any consistent subset (at least part or surah)
 *  - `option1..6` — used by single (2-4) and multi (2-6); blank for yes/no
 *  - `correct`    — yes/no → "yes"|"no"; single → 1-based option number;
 *                   multi → ";"-separated 1-based option numbers
 */
export const CSV_COLUMNS = [
  'format',
  'category',
  'level',
  'part',
  'hizb',
  'quarter',
  'surah',
  'text_ar',
  'text_en',
  'option1_ar',
  'option1_en',
  'option2_ar',
  'option2_en',
  'option3_ar',
  'option3_en',
  'option4_ar',
  'option4_en',
  'option5_ar',
  'option5_en',
  'option6_ar',
  'option6_en',
  'correct',
] as const;

/** Informational columns appended to exports; ignored on re-import. */
export const CSV_EXPORT_EXTRA_COLUMNS = [
  'serialNumber',
  'createdAt',
  'createdBy',
] as const;

const MAX_OPTIONS = 6;

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

/**
 * Serialize rows to a CSV string. A UTF-8 BOM is prepended so spreadsheet apps
 * (Excel) render Arabic correctly.
 */
export function rowsToCsv(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return '﻿' + lines.join('\r\n');
}

function formatCorrect(question: IQuestion): string {
  if (question.format === 'yes_no') return question.correctBoolean ? 'yes' : 'no';
  if (question.format === 'multi_choice') {
    return question.correctAnswerIndices.map((index) => index + 1).join(';');
  }
  return String(question.correctAnswerIndex + 1);
}

/** Build one export row (CSV_COLUMNS + CSV_EXPORT_EXTRA_COLUMNS order). */
export function questionToCsvRow(question: IQuestion): unknown[] {
  const options = 'options' in question ? question.options : [];
  const optionCells: string[] = [];
  for (let i = 0; i < MAX_OPTIONS; i += 1) {
    optionCells.push(options[i]?.ar ?? '', options[i]?.en ?? '');
  }

  const category =
    question.questionType.name.en || question.questionType.name.ar || '';

  return [
    question.format,
    category,
    question.level,
    question.part ?? '',
    question.hizb ?? '',
    question.quarter ?? '',
    question.surahNumber ?? '',
    question.text.ar,
    question.text.en,
    ...optionCells,
    formatCorrect(question),
    // extras
    question.serialNumber,
    question.createdAt instanceof Date
      ? question.createdAt.toISOString()
      : String(question.createdAt ?? ''),
    question.createdByName ?? question.createdBy ?? '',
  ];
}
