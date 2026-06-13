import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Capability,
  CapabilityDocument,
} from './schemas/capability.schema';
import { ICapability } from './interfaces/capability.interface';
import { CapabilityQueryDto } from './dto/capability-query.dto';
import { UpdateCapabilityDto } from './dto/update-capability.dto';

interface UpsertCapabilityInput {
  name: string;
  description?: string | null;
  removable?: boolean;
}

@Injectable()
export class CapabilitiesRepository {
  constructor(
    @InjectModel(Capability.name)
    private readonly capabilityModel: Model<CapabilityDocument>,
  ) {}

  async findAll(
    query: CapabilityQueryDto,
  ): Promise<{ capabilities: ICapability[]; total: number }> {
    const filter = this.buildFilter(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [docs, total] = await Promise.all([
      this.capabilityModel
        .find(filter)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.capabilityModel.countDocuments(filter).exec(),
    ]);

    return {
      capabilities: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }

  async findById(id: string): Promise<ICapability | null> {
    const doc = await this.capabilityModel.findById(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async findBySlug(slug: string): Promise<ICapability | null> {
    const doc = await this.capabilityModel.findOne({ slug }).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async update(
    id: string,
    dto: UpdateCapabilityDto,
  ): Promise<ICapability | null> {
    const doc = await this.capabilityModel
      .findByIdAndUpdate(id, dto, { new: true })
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async deleteById(id: string): Promise<ICapability | null> {
    const doc = await this.capabilityModel.findByIdAndDelete(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async upsertBySlug(
    slug: string,
    input: UpsertCapabilityInput,
  ): Promise<ICapability> {
    const doc = await this.capabilityModel
      .findOneAndUpdate(
        { slug },
        {
          $set: {
            name: input.name,
            slug,
            description: input.description ?? null,
            removable: input.removable ?? false,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.mapToEntity(doc);
  }

  private buildFilter(query: CapabilityQueryDto): Record<string, unknown> {
    if (!query.search) {
      return {};
    }

    return {
      $or: [
        { name: { $regex: query.search, $options: 'i' } },
        { slug: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ],
    };
  }

  private mapToEntity(doc: CapabilityDocument): ICapability {
    return {
      id: String(doc._id),
      name: doc.name,
      slug: doc.slug,
      description: doc.description ?? null,
      removable: doc.removable,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
