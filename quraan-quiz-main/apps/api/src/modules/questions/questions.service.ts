import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  getValidSelectionOptions,
  type QuranSelectionFilter,
} from '@workspace/quran';
import {
  AuditAction,
  LocalizationService,
  normalizeLocalizedText,
  PaginatedResponseDto,
  RequestContextService,
} from '@/common';
import { AuditLogService } from '@/modules/audit-log';
import { QuestionTypesRepository } from '@/modules/question-types';
import { UsersRepository } from '@/modules/users/users.repository';
import {
  CreateQuestionDto,
  QUESTION_FORMATS,
  QUESTION_LEVELS,
} from './dto/create-question.dto';
import { ImportQuestionRowDto } from './dto/bulk-import-questions.dto';
import { QuestionQueryDto } from './dto/question-query.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import {
  CSV_COLUMNS,
  CSV_EXPORT_EXTRA_COLUMNS,
  questionToCsvRow,
  rowsToCsv,
} from './questions-csv.util';

export interface BulkImportResult {
  created: number;
  failed: Array<{ row: number; error: string }>;
}
import {
  IQuestion,
  IQuestionLocalizedText,
  QuestionFormat,
} from './interfaces/question.interface';
import { QuestionsRepository } from './questions.repository';

interface ResolvedShape {
  format: QuestionFormat;
  options?: IQuestionLocalizedText[];
  correctAnswerIndex?: 0 | 1 | 2 | 3;
  correctAnswerIndices?: number[];
  correctBoolean?: boolean;
}

@Injectable()
export class QuestionsService {
  private readonly MAX_SERIAL_ATTEMPTS = 25;

  constructor(
    private readonly questionsRepository: QuestionsRepository,
    private readonly questionTypesRepository: QuestionTypesRepository,
    private readonly usersRepository: UsersRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(query: QuestionQueryDto) {
    const { questions, total } = await this.questionsRepository.findAll(query);
    await this.attachCreatorNames(questions);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    return PaginatedResponseDto.paginated(
      questions,
      total,
      page,
      pageSize,
      'questions.read.success',
    );
  }

  /** Resolve `createdBy` ids to display names in-place (best effort). */
  private async attachCreatorNames(questions: IQuestion[]): Promise<void> {
    if (questions.length === 0) return;
    const nameById = await this.usersRepository.findNamesByIds(
      questions.map((question) => question.createdBy),
    );
    for (const question of questions) {
      const name = nameById.get(question.createdBy);
      if (name) question.createdByName = name;
    }
  }

  async findOne(id: string): Promise<IQuestion> {
    const question = await this.questionsRepository.findById(id);
    if (!question) {
      throw new NotFoundException('errors.questions.notFound');
    }

    return question;
  }

  async create(dto: CreateQuestionDto): Promise<IQuestion> {
    await this.assertQuestionTypeExists(dto.questionTypeId);
    this.assertValidSelection(
      dto.part,
      dto.hizb,
      dto.quarter,
      dto.surahNumber,
    );

    const text = normalizeLocalizedText(dto.text);
    this.assertLocalizedTextFilled(text, 'errors.questions.bilingualRequired');

    const shape = this.assertValidShape({
      format: dto.format,
      options: dto.options,
      correctAnswerIndex: dto.correctAnswerIndex,
      correctAnswerIndices: dto.correctAnswerIndices,
      correctBoolean: dto.correctBoolean,
    });

    const serialNumber = await this.generateUniqueSerialNumber();
    const createdBy = this.getCurrentUserId();

    const question = await this.questionsRepository.create(
      {
        serialNumber,
        format: shape.format,
        level: dto.level,
        part: dto.part,
        hizb: dto.hizb,
        quarter: dto.quarter,
        surahNumber: dto.surahNumber,
        questionTypeId: dto.questionTypeId,
        text,
        options: shape.options,
        correctAnswerIndex: shape.correctAnswerIndex,
        correctAnswerIndices: shape.correctAnswerIndices,
        correctBoolean: shape.correctBoolean,
      },
      createdBy,
    );

    await this.auditLogService.log({
      entityType: 'Question',
      entityId: this.requireEntityId(question),
      action: AuditAction.CREATE,
      snapshot: question,
      performedBy: createdBy,
    });

    return question;
  }

  async update(id: string, dto: UpdateQuestionDto): Promise<IQuestion> {
    const existing = await this.questionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.questions.notFound');
    }

    if ((dto as Record<string, unknown>).serialNumber !== undefined) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'errors.questions.serialNumberImmutable',
      });
    }

    const questionTypeId = dto.questionTypeId ?? existing.questionType.id;
    await this.assertQuestionTypeExists(questionTypeId);

    const part = dto.part ?? existing.part;
    const hizb = dto.hizb ?? existing.hizb;
    const quarter = dto.quarter ?? existing.quarter;
    const surahNumber = dto.surahNumber ?? existing.surahNumber;
    this.assertValidSelection(part, hizb, quarter, surahNumber);
    if (dto.text) {
      this.assertLocalizedTextFilled(
        normalizeLocalizedText(dto.text),
        'errors.questions.bilingualRequired',
      );
    }

    const format: QuestionFormat = dto.format ?? existing.format;

    const formatChanged = dto.format !== undefined && dto.format !== existing.format;
    const shapeProvided =
      dto.options !== undefined ||
      dto.correctAnswerIndex !== undefined ||
      dto.correctAnswerIndices !== undefined ||
      dto.correctBoolean !== undefined;

    let resolvedShape: ResolvedShape | null = null;
    if (formatChanged || shapeProvided) {
      const merged = this.mergeShapeForUpdate(existing, dto, format);
      resolvedShape = this.assertValidShape(merged);
    }

    const before = await this.questionsRepository.findRawById(id);
    if (!before) {
      throw new NotFoundException('errors.questions.notFound');
    }

    const updated = await this.questionsRepository.update(
      id,
      {
        format: dto.format,
        level: dto.level,
        part: dto.part,
        hizb: dto.hizb,
        quarter: dto.quarter,
        surahNumber: dto.surahNumber,
        questionTypeId: dto.questionTypeId,
        text: dto.text ? normalizeLocalizedText(dto.text) : undefined,
        options: resolvedShape?.options,
        correctAnswerIndex: resolvedShape?.correctAnswerIndex,
        correctAnswerIndices: resolvedShape?.correctAnswerIndices,
        correctBoolean: resolvedShape?.correctBoolean,
        clearOptions: resolvedShape ? resolvedShape.format === 'yes_no' : false,
        clearCorrectAnswerIndex: resolvedShape
          ? resolvedShape.format !== 'single_choice'
          : false,
        clearCorrectAnswerIndices: resolvedShape
          ? resolvedShape.format !== 'multi_choice'
          : false,
        clearCorrectBoolean: resolvedShape
          ? resolvedShape.format !== 'yes_no'
          : false,
      },
      this.getCurrentUserId(),
    );

    if (!updated) {
      throw new NotFoundException('errors.questions.notFound');
    }

    const after = await this.questionsRepository.findRawById(id);
    if (!after) {
      throw new NotFoundException('errors.questions.notFound');
    }

    const changes = this.auditLogService.calculateChanges(before, after);
    if (changes) {
      await this.auditLogService.log({
        entityType: 'Question',
        entityId: this.requireEntityId(updated, id),
        action: AuditAction.UPDATE,
        changes,
        performedBy: this.getCurrentUserId(),
      });
    }

    return updated;
  }

  async remove(id: string): Promise<IQuestion> {
    const deleted = await this.questionsRepository.softDelete(
      id,
      this.getCurrentUserId(),
    );

    if (!deleted) {
      throw new NotFoundException('errors.questions.notFound');
    }

    await this.auditLogService.log({
      entityType: 'Question',
      entityId: this.requireEntityId(deleted, id),
      action: AuditAction.DELETE,
      performedBy: this.getCurrentUserId(),
    });

    return deleted;
  }

  async restore(id: string): Promise<IQuestion> {
    const restored = await this.questionsRepository.restore(
      id,
      this.getCurrentUserId(),
    );

    if (!restored) {
      throw new NotFoundException('errors.questions.notFound');
    }

    await this.auditLogService.log({
      entityType: 'Question',
      entityId: this.requireEntityId(restored, id),
      action: AuditAction.RESTORE,
      performedBy: this.getCurrentUserId(),
    });

    return restored;
  }

  /** Build a CSV (honoring the same filters as the list) of all matching rows. */
  async exportCsv(query: QuestionQueryDto): Promise<string> {
    const questions = await this.questionsRepository.findAllForExport(query);
    await this.attachCreatorNames(questions);
    const headers = [...CSV_COLUMNS, ...CSV_EXPORT_EXTRA_COLUMNS];
    const rows = questions.map((question) => questionToCsvRow(question));
    return rowsToCsv(headers, rows);
  }

  /**
   * Create many questions from parsed CSV rows. Each row is created
   * independently (reusing `create`) so one bad row never blocks the rest;
   * failures are returned per-row (1-based, accounting for the header line).
   */
  async bulkImport(items: ImportQuestionRowDto[]): Promise<BulkImportResult> {
    const categoryByName = await this.buildCategoryNameMap();
    let created = 0;
    const failed: BulkImportResult['failed'] = [];

    for (let index = 0; index < items.length; index += 1) {
      try {
        const dto = this.parseImportRow(items[index], categoryByName);
        await this.create(dto);
        created += 1;
      } catch (error) {
        failed.push({ row: index + 2, error: this.extractRowError(error) });
      }
    }

    return { created, failed };
  }

  private async buildCategoryNameMap(): Promise<Map<string, string>> {
    const { questionTypes } = await this.questionTypesRepository.findAll({
      page: 1,
      pageSize: 1000,
    } as never);
    const map = new Map<string, string>();
    for (const questionType of questionTypes) {
      if (questionType.name.en) {
        map.set(questionType.name.en.trim().toLowerCase(), questionType.id);
      }
      if (questionType.name.ar) {
        map.set(questionType.name.ar.trim().toLowerCase(), questionType.id);
      }
    }
    return map;
  }

  private parseImportRow(
    row: ImportQuestionRowDto,
    categoryByName: Map<string, string>,
  ): CreateQuestionDto {
    const cell = (key: string): string =>
      ((row as Record<string, string | undefined>)[key] ?? '').trim();

    const format = cell('format').toLowerCase();
    if (!(QUESTION_FORMATS as readonly string[]).includes(format)) {
      throw new Error(
        `Invalid format "${cell('format')}" (use yes_no, single_choice, or multi_choice)`,
      );
    }

    const level = cell('level').toLowerCase();
    if (!(QUESTION_LEVELS as readonly string[]).includes(level)) {
      throw new Error(`Invalid level "${cell('level')}" (use easy, medium, or hard)`);
    }

    const questionTypeId = categoryByName.get(cell('category').toLowerCase());
    if (!questionTypeId) {
      throw new Error(`Unknown category "${cell('category')}"`);
    }

    const text = { ar: cell('text_ar'), en: cell('text_en') };
    if (!text.ar || !text.en) {
      throw new Error('Both text_ar and text_en are required');
    }

    const toNumber = (key: string): number | undefined => {
      const value = cell(key);
      if (!value) return undefined;
      const parsed = Number(value);
      if (!Number.isInteger(parsed)) {
        throw new Error(`${key} "${value}" is not a valid number`);
      }
      return parsed;
    };

    const base = {
      questionTypeId,
      level: level as CreateQuestionDto['level'],
      part: toNumber('part'),
      hizb: toNumber('hizb'),
      quarter: toNumber('quarter'),
      surahNumber: toNumber('surah'),
      text,
    };

    if (format === 'yes_no') {
      const value = cell('correct').toLowerCase();
      const truthy = ['yes', 'true', '1', 'y'];
      const falsy = ['no', 'false', '0', 'n'];
      if (!truthy.includes(value) && !falsy.includes(value)) {
        throw new Error(
          `Invalid correct "${cell('correct')}" for yes_no (use yes or no)`,
        );
      }
      return {
        ...base,
        format: 'yes_no',
        correctBoolean: truthy.includes(value),
      } as CreateQuestionDto;
    }

    const options: Array<{ ar: string; en: string }> = [];
    for (let i = 1; i <= 6; i += 1) {
      const ar = cell(`option${i}_ar`);
      const en = cell(`option${i}_en`);
      if (ar || en) options.push({ ar, en });
    }

    if (format === 'single_choice') {
      const correct = toNumber('correct');
      if (correct === undefined) {
        throw new Error('correct must be the 1-based option number for single_choice');
      }
      return {
        ...base,
        format: 'single_choice',
        options,
        correctAnswerIndex: (correct - 1) as 0 | 1 | 2 | 3,
      } as CreateQuestionDto;
    }

    const tokens = cell('correct')
      .split(/[;,]/)
      .map((token) => token.trim())
      .filter(Boolean);
    if (tokens.length === 0) {
      throw new Error(
        'correct must list the 1-based correct option numbers for multi_choice',
      );
    }
    const correctAnswerIndices = tokens.map((token) => {
      const parsed = Number(token);
      if (!Number.isInteger(parsed)) {
        throw new Error(`"${token}" is not a valid option number`);
      }
      return parsed - 1;
    });

    return {
      ...base,
      format: 'multi_choice',
      options,
      correctAnswerIndices,
    } as CreateQuestionDto;
  }

  /** Turn a thrown error into a human, localized per-row message. */
  private extractRowError(error: unknown): string {
    if (
      error instanceof BadRequestException ||
      error instanceof NotFoundException
    ) {
      const response = error.getResponse();
      const key =
        typeof response === 'string'
          ? response
          : (response as { message?: string })?.message;
      if (typeof key === 'string') {
        return LocalizationService.translate(
          key,
          undefined,
          RequestContextService.getLanguage(),
        );
      }
    }
    if (error instanceof Error) return error.message;
    return 'Unknown error';
  }

  private mergeShapeForUpdate(
    existing: IQuestion,
    dto: UpdateQuestionDto,
    format: QuestionFormat,
  ): ResolvedShape {
    const merged: ResolvedShape = { format };

    if (format === existing.format && dto.format === undefined) {
      // Format unchanged — fall back to existing values for fields the caller didn't provide.
      if (existing.format === 'single_choice') {
        merged.options = dto.options ?? existing.options;
        merged.correctAnswerIndex =
          dto.correctAnswerIndex ?? existing.correctAnswerIndex;
      } else if (existing.format === 'multi_choice') {
        merged.options = dto.options ?? existing.options;
        merged.correctAnswerIndices =
          dto.correctAnswerIndices ?? existing.correctAnswerIndices;
      } else if (existing.format === 'yes_no') {
        merged.correctBoolean = dto.correctBoolean ?? existing.correctBoolean;
      }
      return merged;
    }

    // Format changed (or being set) — only use values from the dto.
    merged.options = dto.options;
    merged.correctAnswerIndex = dto.correctAnswerIndex;
    merged.correctAnswerIndices = dto.correctAnswerIndices;
    merged.correctBoolean = dto.correctBoolean;
    return merged;
  }

  private assertValidShape(input: ResolvedShape): ResolvedShape {
    switch (input.format) {
      case 'yes_no': {
        if (typeof input.correctBoolean !== 'boolean') {
          throw new BadRequestException({
            errorCode: 'INVALID_INPUT',
            message: 'errors.questions.invalidYesNoAnswer',
          });
        }
        return { format: 'yes_no', correctBoolean: input.correctBoolean };
      }
      case 'single_choice': {
        const options = this.normalizeAndAssertOptions(input.options, 2, 4);
        if (
          input.correctAnswerIndex === undefined ||
          !Number.isInteger(input.correctAnswerIndex) ||
          input.correctAnswerIndex < 0 ||
          input.correctAnswerIndex >= options.length
        ) {
          throw new BadRequestException({
            errorCode: 'INVALID_INPUT',
            message: 'errors.questions.invalidOptions',
          });
        }
        return {
          format: 'single_choice',
          options,
          correctAnswerIndex: input.correctAnswerIndex,
        };
      }
      case 'multi_choice': {
        const options = this.normalizeAndAssertOptions(input.options, 2, 6);
        const indices = input.correctAnswerIndices ?? [];
        if (indices.length < 2) {
          throw new BadRequestException({
            errorCode: 'INVALID_INPUT',
            message: 'errors.questions.multiChoiceNeedsTwoCorrect',
          });
        }
        const unique = new Set(indices);
        if (unique.size !== indices.length) {
          throw new BadRequestException({
            errorCode: 'INVALID_INPUT',
            message: 'errors.questions.invalidOptions',
          });
        }
        if (
          indices.some(
            (index) =>
              !Number.isInteger(index) ||
              index < 0 ||
              index >= options.length,
          )
        ) {
          throw new BadRequestException({
            errorCode: 'INVALID_INPUT',
            message: 'errors.questions.invalidOptions',
          });
        }
        return {
          format: 'multi_choice',
          options,
          correctAnswerIndices: [...indices].sort((a, b) => a - b),
        };
      }
      default:
        throw new BadRequestException({
          errorCode: 'INVALID_INPUT',
          message: 'errors.questions.invalidFormat',
        });
    }
  }

  private normalizeAndAssertOptions(
    options: IQuestionLocalizedText[] | undefined,
    min: number,
    max: number,
  ): IQuestionLocalizedText[] {
    if (!Array.isArray(options) || options.length < min || options.length > max) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'errors.questions.invalidOptions',
      });
    }

    const normalized = options.map((option) => normalizeLocalizedText(option));
    normalized.forEach((option) =>
      this.assertLocalizedTextFilled(
        option,
        'errors.questions.bilingualRequired',
      ),
    );
    return normalized;
  }

  /**
   * Flexible Quran reference: any consistent subset of part/hizb/quarter/surah
   * is allowed, as long as at least one anchor (part or surah) is provided.
   * Each provided field must be valid given the others — e.g. surah-only,
   * part-only, part+surah, or the full chain all pass; an inconsistent combo
   * (a surah that doesn't belong to the chosen part) is rejected.
   */
  private assertValidSelection(
    part: number | undefined | null,
    hizb: number | undefined | null,
    quarter: number | undefined | null,
    surahNumber: number | undefined | null,
  ): void {
    const provided: QuranSelectionFilter = {};
    if (part !== undefined && part !== null) provided.part = part;
    if (hizb !== undefined && hizb !== null) provided.hizb = hizb;
    if (quarter !== undefined && quarter !== null) provided.quarter = quarter;
    if (surahNumber !== undefined && surahNumber !== null) {
      provided.surahNumber = surahNumber;
    }

    // Require at least one anchor: a part or a surah.
    if (provided.part === undefined && provided.surahNumber === undefined) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'errors.questions.invalidSelectionChain',
      });
    }

    const optionKey = {
      part: 'parts',
      hizb: 'hizbs',
      quarter: 'quarters',
      surahNumber: 'surahNumbers',
    } as const;

    for (const field of Object.keys(optionKey) as (keyof typeof optionKey)[]) {
      const value = provided[field];
      if (value === undefined) continue;
      const others = { ...provided };
      delete others[field];
      const valid = getValidSelectionOptions(others)[optionKey[field]];
      if (!valid.includes(value)) {
        throw new BadRequestException({
          errorCode: 'INVALID_INPUT',
          message: 'errors.questions.invalidSelectionChain',
        });
      }
    }
  }

  private async assertQuestionTypeExists(questionTypeId: string): Promise<void> {
    const questionType = await this.questionTypesRepository.findById(questionTypeId);
    if (!questionType) {
      throw new NotFoundException('errors.questionTypes.notFound');
    }
  }

  private async generateUniqueSerialNumber(): Promise<number> {
    for (let attempt = 0; attempt < this.MAX_SERIAL_ATTEMPTS; attempt += 1) {
      const serialNumber = Math.floor(100000 + Math.random() * 900000);
      const existing = await this.questionsRepository.findBySerialNumber(serialNumber);
      if (!existing) {
        return serialNumber;
      }
    }

    throw new InternalServerErrorException('errors.questions.serialGenerationFailed');
  }

  private getCurrentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new UnauthorizedException('errors.auth.missingUserContext');
    }
    return userId;
  }

  private assertLocalizedTextFilled(
    value: IQuestionLocalizedText,
    message: string,
  ): void {
    if (!value.ar || !value.en) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message,
      });
    }
  }

  private requireEntityId(question: IQuestion, fallbackId?: string): string {
    if (question.id) {
      return question.id;
    }
    if (fallbackId) {
      return fallbackId;
    }
    throw new NotFoundException('errors.questions.notFound');
  }
}
