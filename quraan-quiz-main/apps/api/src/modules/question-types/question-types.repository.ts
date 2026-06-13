import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { QuestionType, QuestionTypeDocument } from './schemas/question-type.schema';
import { IQuestionType } from './interfaces/question-type.interface';
import { QuestionTypeQueryDto } from './dto/question-type-query.dto';

interface QuestionTypeNameInput {
  ar: string;
  en: string;
}

interface CreateQuestionTypeInput {
  name: QuestionTypeNameInput;
  normalizedNameAr: string;
  normalizedNameEn: string;
}

interface UpdateQuestionTypeInput extends Partial<CreateQuestionTypeInput> {}

@Injectable()
export class QuestionTypesRepository {
  constructor(
    @InjectModel(QuestionType.name)
    private readonly questionTypeModel: Model<QuestionTypeDocument>,
  ) {}

  async findAll(
    query: QuestionTypeQueryDto,
  ): Promise<{ questionTypes: IQuestionType[]; total: number }> {
    const filter = this.buildFilter(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;
    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [docs, total] = await Promise.all([
      this.questionTypeModel
        .find(filter)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.questionTypeModel.countDocuments(filter).exec(),
    ]);

    return {
      questionTypes: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }

  async findById(id: string): Promise<IQuestionType | null> {
    const doc = await this.questionTypeModel.findById(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async create(input: CreateQuestionTypeInput): Promise<IQuestionType> {
    const doc = await this.questionTypeModel.create(input);
    return this.mapToEntity(doc);
  }

  async update(
    id: string,
    input: UpdateQuestionTypeInput,
  ): Promise<IQuestionType | null> {
    const doc = await this.questionTypeModel
      .findByIdAndUpdate(id, input, { new: true })
      .exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async deleteById(id: string): Promise<IQuestionType | null> {
    const doc = await this.questionTypeModel.findByIdAndDelete(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async upsertByNormalizedName(
    input: CreateQuestionTypeInput,
  ): Promise<IQuestionType> {
    const doc = await this.questionTypeModel
      .findOneAndUpdate(
        {
          $or: [
            { normalizedNameAr: input.normalizedNameAr },
            { normalizedNameEn: input.normalizedNameEn },
          ],
        },
        {
          $set: {
            name: input.name,
            normalizedNameAr: input.normalizedNameAr,
            normalizedNameEn: input.normalizedNameEn,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.mapToEntity(doc);
  }

  async findDuplicateByNormalizedNames(
    normalizedNameAr: string,
    normalizedNameEn: string,
    excludeId?: string,
  ): Promise<IQuestionType | null> {
    const filter: Record<string, unknown> = {
      $or: [
        { normalizedNameAr },
        { normalizedNameEn },
      ],
    };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const doc = await this.questionTypeModel.findOne(filter).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  private buildFilter(query: QuestionTypeQueryDto): Record<string, unknown> {
    if (!query.search) {
      return {};
    }

    return {
      $or: [
        { 'name.ar': { $regex: query.search, $options: 'i' } },
        { 'name.en': { $regex: query.search, $options: 'i' } },
      ],
    };
  }

  private mapToEntity(doc: QuestionTypeDocument): IQuestionType {
    return {
      id: String(doc._id),
      name: {
        ar: doc.name.ar,
        en: doc.name.en,
      },
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
