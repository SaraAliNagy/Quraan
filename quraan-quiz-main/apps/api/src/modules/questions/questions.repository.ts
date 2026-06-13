import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { getSurahByNumber } from '@workspace/quran';
import { Model, Types } from 'mongoose';
import { IQuestionType } from '@/modules/question-types';
import { QuestionQueryDto } from './dto/question-query.dto';
import {
  IMultiChoiceQuestion,
  IQuestion,
  IQuestionLocalizedText,
  ISingleChoiceQuestion,
  IYesNoQuestion,
  QuestionFormat,
} from './interfaces/question.interface';
import { Question, QuestionDocument } from './schemas/question.schema';

interface PopulatedQuestionType {
  _id: unknown;
  name?: IQuestionLocalizedText;
  createdAt?: Date;
  updatedAt?: Date;
}

interface CreateQuestionInput {
  serialNumber: number;
  format: QuestionFormat;
  level: 'easy' | 'medium' | 'hard';
  part?: number | null;
  hizb?: number | null;
  quarter?: number | null;
  surahNumber?: number | null;
  questionTypeId: string;
  text: IQuestionLocalizedText;
  options?: IQuestionLocalizedText[];
  correctAnswerIndex?: 0 | 1 | 2 | 3;
  correctAnswerIndices?: number[];
  correctBoolean?: boolean;
}

interface UpdateQuestionInput extends Partial<Omit<CreateQuestionInput, 'serialNumber'>> {
  // When the format changes, fields belonging to the old format must be unset.
  clearOptions?: boolean;
  clearCorrectAnswerIndex?: boolean;
  clearCorrectAnswerIndices?: boolean;
  clearCorrectBoolean?: boolean;
}

interface UpsertQuestionInput extends CreateQuestionInput {
  createdBy?: string;
  modifiedBy?: string;
}

@Injectable()
export class QuestionsRepository {
  private readonly populateFields = [{ path: 'questionType', select: 'name createdAt updatedAt' }];

  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
  ) {}

  async findAll(
    query: QuestionQueryDto,
  ): Promise<{ questions: IQuestion[]; total: number }> {
    const filter = this.buildFilter(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;
    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [docs, total] = await Promise.all([
      this.questionModel
        .find(filter)
        .populate(this.populateFields)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.questionModel.countDocuments(filter).exec(),
    ]);

    return {
      questions: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }

  /**
   * Fetch every question matching the filters (no pagination), for CSV export.
   * Hard-capped to keep memory bounded.
   */
  async findAllForExport(query: QuestionQueryDto): Promise<IQuestion[]> {
    const filter = this.buildFilter(query);
    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const docs = await this.questionModel
      .find(filter)
      .populate(this.populateFields)
      .sort({ [sortBy]: sortDirection })
      .limit(10000)
      .exec();

    return docs.map((doc) => this.mapToEntity(doc));
  }

  async findById(id: string): Promise<IQuestion | null> {
    const doc = await this.questionModel
      .findOne({ _id: id, isDeleted: false })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async findRawById(id: string): Promise<Record<string, unknown> | null> {
    return this.questionModel.findById(id).lean().exec() as Promise<
      Record<string, unknown> | null
    >;
  }

  async findBySerialNumber(serialNumber: number): Promise<IQuestion | null> {
    const doc = await this.questionModel
      .findOne({ serialNumber })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async create(input: CreateQuestionInput, createdBy: string): Promise<IQuestion> {
    const doc = await this.questionModel.create({
      serialNumber: input.serialNumber,
      format: input.format,
      level: input.level,
      part: input.part,
      hizb: input.hizb,
      quarter: input.quarter,
      surahNumber: input.surahNumber,
      questionType: input.questionTypeId,
      text: input.text,
      options: input.options,
      correctAnswerIndex: input.correctAnswerIndex,
      correctAnswerIndices: input.correctAnswerIndices,
      correctBoolean: input.correctBoolean,
      createdBy,
      modifiedBy: createdBy,
      status: 'active',
    });

    const populated = await doc.populate(this.populateFields);
    return this.mapToEntity(populated);
  }

  async update(
    id: string,
    input: UpdateQuestionInput,
    modifiedBy: string,
  ): Promise<IQuestion | null> {
    const setData: Record<string, unknown> = {
      modifiedBy,
      modifiedAt: new Date(),
    };
    const unsetData: Record<string, ''> = {};

    if (input.format !== undefined) setData.format = input.format;
    if (input.level !== undefined) setData.level = input.level;
    if (input.part !== undefined) setData.part = input.part;
    if (input.hizb !== undefined) setData.hizb = input.hizb;
    if (input.quarter !== undefined) setData.quarter = input.quarter;
    if (input.surahNumber !== undefined) setData.surahNumber = input.surahNumber;
    if (input.questionTypeId !== undefined) {
      setData.questionType = input.questionTypeId;
    }
    if (input.text !== undefined) setData.text = input.text;

    if (input.options !== undefined) {
      setData.options = input.options;
    } else if (input.clearOptions) {
      unsetData.options = '';
    }

    if (input.correctAnswerIndex !== undefined) {
      setData.correctAnswerIndex = input.correctAnswerIndex;
    } else if (input.clearCorrectAnswerIndex) {
      unsetData.correctAnswerIndex = '';
    }

    if (input.correctAnswerIndices !== undefined) {
      setData.correctAnswerIndices = input.correctAnswerIndices;
    } else if (input.clearCorrectAnswerIndices) {
      unsetData.correctAnswerIndices = '';
    }

    if (input.correctBoolean !== undefined) {
      setData.correctBoolean = input.correctBoolean;
    } else if (input.clearCorrectBoolean) {
      unsetData.correctBoolean = '';
    }

    const updateOp: Record<string, unknown> = { $set: setData };
    if (Object.keys(unsetData).length > 0) {
      updateOp.$unset = unsetData;
    }

    const doc = await this.questionModel
      .findOneAndUpdate({ _id: id, isDeleted: false }, updateOp, { new: true })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async softDelete(id: string, deletedBy: string): Promise<IQuestion | null> {
    const doc = await this.questionModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
          modifiedBy: deletedBy,
          modifiedAt: new Date(),
        },
        { new: true },
      )
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async upsertBySerialNumber(input: UpsertQuestionInput): Promise<IQuestion> {
    const now = new Date();
    const createdBy = input.createdBy ?? 'seeder-system';
    const modifiedBy = input.modifiedBy ?? 'seeder-system';

    const setData: Record<string, unknown> = {
      format: input.format,
      level: input.level,
      part: input.part,
      hizb: input.hizb,
      quarter: input.quarter,
      surahNumber: input.surahNumber,
      questionType: input.questionTypeId,
      text: input.text,
      isDeleted: false,
      deletedAt: null,
      deletedBy: null,
      modifiedBy,
      modifiedAt: now,
    };
    const unsetData: Record<string, ''> = {};

    if (input.format === 'yes_no') {
      setData.correctBoolean = input.correctBoolean;
      unsetData.options = '';
      unsetData.correctAnswerIndex = '';
      unsetData.correctAnswerIndices = '';
    } else if (input.format === 'single_choice') {
      setData.options = input.options;
      setData.correctAnswerIndex = input.correctAnswerIndex;
      unsetData.correctAnswerIndices = '';
      unsetData.correctBoolean = '';
    } else {
      setData.options = input.options;
      setData.correctAnswerIndices = input.correctAnswerIndices;
      unsetData.correctAnswerIndex = '';
      unsetData.correctBoolean = '';
    }

    const updateOp: Record<string, unknown> = {
      $set: setData,
      $setOnInsert: {
        serialNumber: input.serialNumber,
        status: 'active',
        createdBy,
        createdAt: now,
      },
    };
    if (Object.keys(unsetData).length > 0) {
      updateOp.$unset = unsetData;
    }

    const doc = await this.questionModel
      .findOneAndUpdate({ serialNumber: input.serialNumber }, updateOp, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      })
      .populate(this.populateFields)
      .exec();

    return this.mapToEntity(doc);
  }

  async restore(id: string, modifiedBy: string): Promise<IQuestion | null> {
    const doc = await this.questionModel
      .findOneAndUpdate(
        { _id: id, isDeleted: true },
        {
          isDeleted: false,
          deletedAt: null,
          deletedBy: null,
          modifiedBy,
          modifiedAt: new Date(),
        },
        { new: true },
      )
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  private buildFilter(query: QuestionQueryDto): Record<string, unknown> {
    const filter: Record<string, unknown> = {};

    switch (query.deletedState) {
      case 'deleted':
        filter.isDeleted = true;
        break;
      case 'all':
        break;
      default:
        filter.isDeleted = false;
        break;
    }

    if (query.serialNumber !== undefined) filter.serialNumber = query.serialNumber;
    if (query.level) filter.level = query.level;
    if (query.format) filter.format = query.format;
    if (query.questionTypeId) {
      filter.questionType = new Types.ObjectId(query.questionTypeId);
    }
    if (query.part !== undefined) filter.part = query.part;
    if (query.hizb !== undefined) filter.hizb = query.hizb;
    if (query.quarter !== undefined) filter.quarter = query.quarter;
    if (query.surahNumber !== undefined) filter.surahNumber = query.surahNumber;

    if (query.search) {
      const serialNumber = Number(query.search);
      const orFilters: Record<string, unknown>[] = [
        { 'text.ar': { $regex: query.search, $options: 'i' } },
        { 'text.en': { $regex: query.search, $options: 'i' } },
      ];

      if (Number.isInteger(serialNumber)) {
        orFilters.push({ serialNumber });
      }

      filter.$or = orFilters;
    }

    return filter;
  }

  private mapToEntity(doc: QuestionDocument): IQuestion {
    const surah = doc.surahNumber ? getSurahByNumber(doc.surahNumber) : undefined;
    const format: QuestionFormat = (doc.format as QuestionFormat) ?? 'single_choice';

    const base = {
      id: String(doc._id),
      serialNumber: doc.serialNumber,
      level: doc.level,
      part: doc.part,
      hizb: doc.hizb,
      quarter: doc.quarter,
      surahNumber: doc.surahNumber ?? null,
      surah: doc.surahNumber
        ? {
            number: doc.surahNumber,
            name: surah?.name ?? { ar: '', en: '' },
          }
        : null,
      questionType: this.mapQuestionType(doc.questionType),
      text: {
        ar: doc.text.ar,
        en: doc.text.en,
      },
      status: doc.status,
      isDeleted: doc.isDeleted,
      deletedAt: doc.deletedAt,
      deletedBy: doc.deletedBy,
      createdBy: doc.createdBy,
      modifiedBy: doc.modifiedBy,
      createdAt: doc.createdAt,
      modifiedAt: doc.modifiedAt,
    };

    if (format === 'yes_no') {
      const yesNo: IYesNoQuestion = {
        ...base,
        format: 'yes_no',
        correctBoolean: Boolean(doc.correctBoolean),
      };
      return yesNo;
    }

    if (format === 'multi_choice') {
      const options = (doc.options ?? []).map((option) => this.mapLocalizedText(option));
      const multi: IMultiChoiceQuestion = {
        ...base,
        format: 'multi_choice',
        options,
        correctAnswerIndices: [...(doc.correctAnswerIndices ?? [])],
      };
      return multi;
    }

    // single_choice (default for legacy docs without `format`)
    const options = doc.options ?? [];
    const single: ISingleChoiceQuestion = {
      ...base,
      format: 'single_choice',
      options: [
        this.mapLocalizedText(options[0]),
        this.mapLocalizedText(options[1]),
        this.mapLocalizedText(options[2]),
        this.mapLocalizedText(options[3]),
      ],
      correctAnswerIndex: (doc.correctAnswerIndex ?? 0) as 0 | 1 | 2 | 3,
    };
    return single;
  }

  private mapLocalizedText(value: unknown): IQuestionLocalizedText {
    if (!value || typeof value !== 'object') {
      return { ar: '', en: '' };
    }

    const source = value as Record<string, unknown>;
    return {
      ar: typeof source.ar === 'string' ? source.ar : '',
      en: typeof source.en === 'string' ? source.en : '',
    };
  }

  private mapQuestionType(value: unknown): IQuestionType {
    const questionType = value as PopulatedQuestionType | string | null | undefined;

    if (!questionType || typeof questionType === 'string') {
      return {
        id: typeof questionType === 'string' ? questionType : '',
        name: { ar: '', en: '' },
      };
    }

    return {
      id: String(questionType._id),
      name: this.mapLocalizedText(questionType.name),
      createdAt: questionType.createdAt,
      updatedAt: questionType.updatedAt,
    };
  }
}
