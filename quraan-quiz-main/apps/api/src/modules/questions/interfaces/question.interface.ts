import { IBaseDocument } from '@/common';
import { IQuestionType } from '@/modules/question-types';

export type QuestionFormat = 'yes_no' | 'single_choice' | 'multi_choice';

export interface IQuestionLocalizedText {
  ar: string;
  en: string;
}

export interface IQuestionSurah {
  number: number;
  name: IQuestionLocalizedText;
}

interface IQuestionBase extends IBaseDocument {
  serialNumber: number;
  level: 'easy' | 'medium' | 'hard';
  part: number | null;
  hizb: number | null;
  quarter: number | null;
  surahNumber: number | null;
  surah: IQuestionSurah | null;
  questionType: IQuestionType;
  text: IQuestionLocalizedText;
  /** Resolved display name of the creating user; absent for seeded/system rows. */
  createdByName?: string;
}

export interface IYesNoQuestion extends IQuestionBase {
  format: 'yes_no';
  correctBoolean: boolean;
}

export interface ISingleChoiceQuestion extends IQuestionBase {
  format: 'single_choice';
  options: [
    IQuestionLocalizedText,
    IQuestionLocalizedText,
    IQuestionLocalizedText,
    IQuestionLocalizedText,
  ];
  correctAnswerIndex: 0 | 1 | 2 | 3;
}

export interface IMultiChoiceQuestion extends IQuestionBase {
  format: 'multi_choice';
  options: IQuestionLocalizedText[];
  correctAnswerIndices: number[];
}

export type IQuestion = IYesNoQuestion | ISingleChoiceQuestion | IMultiChoiceQuestion;
