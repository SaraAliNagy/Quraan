import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { RequestContextService } from '@/common';
import { AuditLogService } from '@/modules/audit-log';
import { QuestionTypesRepository } from '@/modules/question-types';
import { UsersRepository } from '@/modules/users/users.repository';
import { CreateQuestionDto } from './dto/create-question.dto';
import { QuestionsRepository } from './questions.repository';
import { QuestionsService } from './questions.service';

describe('QuestionsService', () => {
  let service: QuestionsService;
  let questionsRepository: jest.Mocked<QuestionsRepository>;
  let questionTypesRepository: jest.Mocked<QuestionTypesRepository>;
  let usersRepository: jest.Mocked<UsersRepository>;
  let auditLogService: jest.Mocked<AuditLogService>;

  const validQuestionType = {
    id: 'question-type-1',
    name: { ar: 'اختيار من متعدد', en: 'Multiple choice' },
  };

  const validCreateDto: CreateQuestionDto = {
    questionTypeId: 'question-type-1',
    format: 'single_choice',
    level: 'easy',
    part: 1,
    hizb: 1,
    quarter: 1,
    surahNumber: 2,
    text: { ar: 'ما اسم السورة؟', en: 'What is the surah name?' },
    options: [
      { ar: 'الفاتحة', en: 'Al-Faatiha' },
      { ar: 'البقرة', en: 'Al-Baqara' },
      { ar: 'آل عمران', en: 'Aal-i-Imraan' },
      { ar: 'النساء', en: 'An-Nisaa' },
    ],
    correctAnswerIndex: 1,
  };

  beforeEach(() => {
    questionsRepository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findRawById: jest.fn(),
      findBySerialNumber: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      restore: jest.fn(),
    } as unknown as jest.Mocked<QuestionsRepository>;

    questionTypesRepository = {
      findById: jest.fn(),
      findAll: jest.fn(),
    } as unknown as jest.Mocked<QuestionTypesRepository>;

    usersRepository = {
      findNamesByIds: jest.fn().mockResolvedValue(new Map()),
    } as unknown as jest.Mocked<UsersRepository>;

    auditLogService = {
      log: jest.fn(),
      calculateChanges: jest.fn(),
    } as unknown as jest.Mocked<AuditLogService>;

    jest.spyOn(RequestContextService, 'getUserId').mockReturnValue('admin-user');

    service = new QuestionsService(
      questionsRepository,
      questionTypesRepository,
      usersRepository,
      auditLogService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a question with a collision-safe six-digit serial number', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);
    questionsRepository.findBySerialNumber
      .mockResolvedValueOnce({
        id: 'existing-question',
        serialNumber: 100000,
      } as never)
      .mockResolvedValueOnce(null);
    questionsRepository.create.mockImplementation(async (payload) => ({
      id: 'question-1',
      serialNumber: payload.serialNumber,
      format: 'single_choice' as const,
      level: payload.level,
      part: payload.part ?? null,
      hizb: payload.hizb ?? null,
      quarter: payload.quarter ?? null,
      surahNumber: payload.surahNumber ?? null,
      surah: payload.surahNumber
        ? { number: payload.surahNumber, name: { ar: 'البقرة', en: 'Al-Baqara' } }
        : null,
      questionType: validQuestionType,
      text: payload.text,
      options: payload.options as [
        { ar: string; en: string },
        { ar: string; en: string },
        { ar: string; en: string },
        { ar: string; en: string },
      ],
      correctAnswerIndex: payload.correctAnswerIndex as 0 | 1 | 2 | 3,
      status: 'active',
      isDeleted: false,
      createdBy: 'admin-user',
      modifiedBy: 'admin-user',
      createdAt: new Date(),
      modifiedAt: new Date(),
    }));

    jest
      .spyOn(Math, 'random')
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.111111);

    const result = await service.create(validCreateDto);

    expect(questionsRepository.findBySerialNumber).toHaveBeenCalledTimes(2);
    expect(result.serialNumber).toBeGreaterThanOrEqual(100000);
    expect(result.serialNumber).toBeLessThanOrEqual(999999);
    expect(questionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        serialNumber: result.serialNumber,
        text: validCreateDto.text,
      }),
      'admin-user',
    );
  });

  it('rejects invalid part-hizb-quarter-surah chains', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);

    await expect(
      service.create({
        ...validCreateDto,
        part: 1,
        hizb: 3,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects when neither a part nor a surah is provided', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);

    await expect(
      service.create({
        ...validCreateDto,
        part: undefined,
        hizb: undefined,
        quarter: undefined,
        surahNumber: undefined,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects whitespace-only bilingual question content', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);

    await expect(
      service.create({
        ...validCreateDto,
        text: { ar: '   ', en: 'Question text' },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects invalid correct answer indexes', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);

    await expect(
      service.create({
        ...validCreateDto,
        correctAnswerIndex: 4 as 0 | 1 | 2 | 3,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('soft deletes and restores a question', async () => {
    questionsRepository.softDelete.mockResolvedValue({
      id: 'question-1',
      serialNumber: 123456,
    } as never);
    questionsRepository.restore.mockResolvedValue({
      id: 'question-1',
      serialNumber: 123456,
    } as never);

    const deleted = await service.remove('question-1');
    const restored = await service.restore('question-1');

    expect(deleted.id).toBe('question-1');
    expect(restored.id).toBe('question-1');
    expect(questionsRepository.softDelete).toHaveBeenCalledWith(
      'question-1',
      'admin-user',
    );
    expect(questionsRepository.restore).toHaveBeenCalledWith(
      'question-1',
      'admin-user',
    );
  });

  it('rejects serial number mutation attempts on update', async () => {
    questionsRepository.findById.mockResolvedValue({
      id: 'question-1',
      serialNumber: 123456,
      format: 'single_choice',
      part: 1,
      hizb: 1,
      quarter: 1,
      surahNumber: 2,
      level: 'easy',
      questionType: validQuestionType,
      text: validCreateDto.text,
      options: validCreateDto.options as [
        { ar: string; en: string },
        { ar: string; en: string },
        { ar: string; en: string },
        { ar: string; en: string },
      ],
      correctAnswerIndex: 1,
      surah: { number: 2, name: { ar: 'البقرة', en: 'Al-Baqara' } },
      status: 'active',
      isDeleted: false,
      createdBy: 'admin-user',
      modifiedBy: 'admin-user',
      createdAt: new Date(),
      modifiedAt: new Date(),
    });

    await expect(
      service.update(
        'question-1',
        { serialNumber: 654321 } as unknown as Parameters<
          QuestionsService['update']
        >[1],
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('fails if a unique serial number cannot be generated', async () => {
    questionTypesRepository.findById.mockResolvedValue(validQuestionType);
    questionsRepository.findBySerialNumber.mockResolvedValue({
      id: 'existing-question',
      serialNumber: 100000,
    } as never);
    jest.spyOn(Math, 'random').mockReturnValue(0);

    await expect(service.create(validCreateDto)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  it('rejects updates when the question cannot be found', async () => {
    questionsRepository.findById.mockResolvedValue(null);

    await expect(
      service.update('missing-question', { level: 'hard' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
