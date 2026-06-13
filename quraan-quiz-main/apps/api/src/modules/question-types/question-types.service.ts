import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import {
  AuditAction,
  normalizeComparableText,
  normalizeLocalizedText,
  PaginatedResponseDto,
  RequestContextService,
} from '@/common';
import { AuditLogService } from '@/modules/audit-log';
import { CreateQuestionTypeDto } from './dto/create-question-type.dto';
import { QuestionTypeQueryDto } from './dto/question-type-query.dto';
import { UpdateQuestionTypeDto } from './dto/update-question-type.dto';
import { IQuestionType } from './interfaces/question-type.interface';
import { QuestionTypesRepository } from './question-types.repository';

@Injectable()
export class QuestionTypesService {
  constructor(
    private readonly questionTypesRepository: QuestionTypesRepository,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(query: QuestionTypeQueryDto) {
    const { questionTypes, total } =
      await this.questionTypesRepository.findAll(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;

    return PaginatedResponseDto.paginated(
      questionTypes,
      total,
      page,
      pageSize,
      'questionTypes.read.success',
    );
  }

  async findOne(id: string): Promise<IQuestionType> {
    const questionType = await this.questionTypesRepository.findById(id);
    if (!questionType) {
      throw new NotFoundException('errors.questionTypes.notFound');
    }

    return questionType;
  }

  async create(dto: CreateQuestionTypeDto): Promise<IQuestionType> {
    const normalized = this.normalizeName(dto.name);
    await this.ensureNameAvailable(normalized.ar, normalized.en);

    const questionType = await this.questionTypesRepository.create({
      name: normalized,
      normalizedNameAr: normalizeComparableText(normalized.ar),
      normalizedNameEn: normalizeComparableText(normalized.en),
    });

    await this.auditLogService.log({
      entityType: 'QuestionType',
      entityId: questionType.id,
      action: AuditAction.CREATE,
      snapshot: questionType,
      performedBy: this.getCurrentUserId(),
    });

    return questionType;
  }

  async update(id: string, dto: UpdateQuestionTypeDto): Promise<IQuestionType> {
    const existing = await this.questionTypesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.questionTypes.notFound');
    }

    const updateData: {
      name?: { ar: string; en: string };
      normalizedNameAr?: string;
      normalizedNameEn?: string;
    } = {};

    if (dto.name) {
      const normalized = this.normalizeName(dto.name);
      await this.ensureNameAvailable(
        normalized.ar,
        normalized.en,
        id,
      );

      updateData.name = normalized;
      updateData.normalizedNameAr = normalizeComparableText(normalized.ar);
      updateData.normalizedNameEn = normalizeComparableText(normalized.en);
    }

    const updated = await this.questionTypesRepository.update(id, updateData);
    if (!updated) {
      throw new NotFoundException('errors.questionTypes.notFound');
    }

    const changes = this.auditLogService.calculateChanges(existing, updated);
    if (changes) {
      await this.auditLogService.log({
        entityType: 'QuestionType',
        entityId: updated.id,
        action: AuditAction.UPDATE,
        changes,
        performedBy: this.getCurrentUserId(),
      });
    }

    return updated;
  }

  async remove(id: string): Promise<IQuestionType> {
    const existing = await this.questionTypesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('errors.questionTypes.notFound');
    }

    const isInUse = await this.connection.collection('questions').countDocuments({
      questionType: new Types.ObjectId(id),
    });

    if (isInUse > 0) {
      throw new BadRequestException({
        errorCode: 'OPERATION_NOT_ALLOWED',
        message: 'errors.questionTypes.inUse',
      });
    }

    const deleted = await this.questionTypesRepository.deleteById(id);
    if (!deleted) {
      throw new InternalServerErrorException('errors.questionTypes.notFound');
    }

    await this.auditLogService.log({
      entityType: 'QuestionType',
      entityId: deleted.id,
      action: AuditAction.DELETE,
      performedBy: this.getCurrentUserId(),
    });

    return deleted;
  }

  private async ensureNameAvailable(
    arabicName: string,
    englishName: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate =
      await this.questionTypesRepository.findDuplicateByNormalizedNames(
        normalizeComparableText(arabicName),
        normalizeComparableText(englishName),
        excludeId,
      );

    if (duplicate) {
      throw new ConflictException('errors.questionTypes.nameTaken');
    }
  }

  private normalizeName(dto: { ar: string; en: string }): {
    ar: string;
    en: string;
  } {
    const normalized = normalizeLocalizedText(dto);
    if (!normalized.ar || !normalized.en) {
      throw new BadRequestException({
        errorCode: 'INVALID_INPUT',
        message: 'errors.questionTypes.bilingualRequired',
      });
    }
    return normalized;
  }

  private getCurrentUserId(): string {
    const userId = RequestContextService.getUserId();
    if (!userId) {
      throw new UnauthorizedException('errors.auth.missingUserContext');
    }
    return userId;
  }
}
