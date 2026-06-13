import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ApplicationQueryDto } from './dto/application-query.dto';
import { IGroupOwnerApplication } from './interfaces/group-owner-application.interface';
import {
  GroupOwnerApplication,
  GroupOwnerApplicationDocument,
  GroupOwnerApplicationStatus,
} from './schemas/group-owner-application.schema';

@Injectable()
export class GroupOwnerApplicationsRepository {
  constructor(
    @InjectModel(GroupOwnerApplication.name)
    private readonly model: Model<GroupOwnerApplicationDocument>,
  ) {}

  async create(input: {
    userId: string;
    message: string | null;
  }): Promise<IGroupOwnerApplication> {
    const payload: Record<string, unknown> = {
      user: new Types.ObjectId(input.userId),
      message: input.message,
      applicationStatus: 'pending',
      createdBy: input.userId,
      modifiedBy: input.userId,
    };
    const doc = await this.model.create(payload);
    const populated = await doc.populate({
      path: 'user',
      select: 'name email phone country',
    });
    return this.map(populated);
  }

  async findPendingByUser(
    userId: string,
  ): Promise<GroupOwnerApplicationDocument | null> {
    const filter: Record<string, unknown> = {
      user: new Types.ObjectId(userId),
      applicationStatus: 'pending',
      isDeleted: false,
    };
    return this.model.findOne(filter).exec();
  }

  async findByUser(userId: string): Promise<IGroupOwnerApplication[]> {
    const filter: Record<string, unknown> = {
      user: new Types.ObjectId(userId),
      isDeleted: false,
    };
    const docs = await this.model
      .find(filter)
      .sort({ createdAt: -1 })
      .populate({ path: 'user', select: 'name email phone country' })
      .exec();
    return docs.map((doc) => this.map(doc));
  }

  async findById(id: string): Promise<GroupOwnerApplicationDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    return this.model.findOne(filter).exec();
  }

  async findAll(
    query: ApplicationQueryDto,
  ): Promise<{ applications: IGroupOwnerApplication[]; total: number }> {
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const filter: Record<string, unknown> = { isDeleted: false };
    if (query.status) {
      filter.applicationStatus = query.status;
    }

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize)
        .populate({ path: 'user', select: 'name email phone country' })
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return { applications: docs.map((doc) => this.map(doc)), total };
  }

  async review(
    id: string,
    status: GroupOwnerApplicationStatus,
    reviewerId: string,
    reviewNote: string | null,
  ): Promise<IGroupOwnerApplication | null> {
    const filter: Record<string, unknown> = { _id: id, isDeleted: false };
    const update: Record<string, unknown> = {
      applicationStatus: status,
      reviewedBy: new Types.ObjectId(reviewerId),
      reviewNote,
      reviewedAt: new Date(),
      modifiedBy: reviewerId,
      modifiedAt: new Date(),
    };
    const doc = await this.model
      .findOneAndUpdate(filter, update, { new: true })
      .populate({ path: 'user', select: 'name email phone country' })
      .exec();
    return doc ? this.map(doc) : null;
  }

  private map(doc: GroupOwnerApplicationDocument): IGroupOwnerApplication {
    const userRef = doc.user as unknown as
      | { _id: unknown; name?: string; email?: string; phone?: string | null; country?: string | null }
      | Types.ObjectId;
    const isPopulated = userRef && typeof userRef === 'object' && 'name' in userRef;

    return {
      id: String(doc._id),
      user: isPopulated
        ? {
            id: String((userRef as { _id: unknown })._id),
            name: (userRef as { name?: string }).name ?? '',
            email: (userRef as { email?: string }).email ?? '',
            phone: (userRef as { phone?: string | null }).phone ?? null,
            country: (userRef as { country?: string | null }).country ?? null,
          }
        : { id: String(userRef), name: '', email: '', phone: null, country: null },
      message: doc.message ?? null,
      applicationStatus: doc.applicationStatus,
      reviewNote: doc.reviewNote ?? null,
      reviewedAt: doc.reviewedAt ?? null,
      createdAt: doc.createdAt,
    };
  }
}
