import { BadRequestException, ConflictException } from '@nestjs/common';
import { Connection } from 'mongoose';
import { RequestContextService } from '@/common';
import { AuditLogService } from '@/modules/audit-log';
import { QuestionTypesRepository } from './question-types.repository';
import { QuestionTypesService } from './question-types.service';

describe('QuestionTypesService', () => {
  let service: QuestionTypesService;
  let repository: jest.Mocked<QuestionTypesRepository>;
  let connection: Pick<Connection, 'collection'>;
  let auditLogService: jest.Mocked<AuditLogService>;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteById: jest.fn(),
      findDuplicateByNormalizedNames: jest.fn(),
    } as unknown as jest.Mocked<QuestionTypesRepository>;

    connection = {
      collection: jest.fn().mockReturnValue({
        countDocuments: jest.fn().mockResolvedValue(0),
      }),
    };

    auditLogService = {
      log: jest.fn(),
      calculateChanges: jest.fn(),
    } as unknown as jest.Mocked<AuditLogService>;

    jest.spyOn(RequestContextService, 'getUserId').mockReturnValue('admin-user');

    service = new QuestionTypesService(
      repository,
      connection as Connection,
      auditLogService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a question type with trimmed bilingual names', async () => {
    repository.findDuplicateByNormalizedNames.mockResolvedValue(null);
    repository.create.mockResolvedValue({
      id: 'question-type-1',
      name: { ar: 'اختبار', en: 'Test' },
    });

    const result = await service.create({
      name: { ar: '  اختبار  ', en: '  Test  ' },
    });

    expect(repository.create).toHaveBeenCalledWith({
      name: { ar: 'اختبار', en: 'Test' },
      normalizedNameAr: 'اختبار',
      normalizedNameEn: 'test',
    });
    expect(result.name).toEqual({ ar: 'اختبار', en: 'Test' });
  });

  it('rejects duplicate normalized question type names', async () => {
    repository.findDuplicateByNormalizedNames.mockResolvedValue({
      id: 'duplicate',
      name: { ar: 'اختبار', en: 'Test' },
    });

    await expect(
      service.create({
        name: { ar: 'اختبار', en: 'test' },
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('blocks deleting a question type that is already in use', async () => {
    repository.findById.mockResolvedValue({
      id: 'question-type-1',
      name: { ar: 'اختبار', en: 'Test' },
    });
    (connection.collection as jest.Mock).mockReturnValue({
      countDocuments: jest.fn().mockResolvedValue(2),
    });

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.deleteById).not.toHaveBeenCalled();
  });
});
