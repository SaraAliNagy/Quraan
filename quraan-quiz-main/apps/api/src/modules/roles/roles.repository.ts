import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CreateRoleDto } from './dto/create-role.dto';
import { RoleQueryDto } from './dto/role-query.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { IRole } from './interfaces/role.interface';
import { Role, RoleDocument } from './schemas/role.schema';

interface UpsertRoleInput {
  name: string;
  description?: string | null;
  capabilities?: string[];
  removable?: boolean;
}

@Injectable()
export class RolesRepository {
  constructor(
    @InjectModel(Role.name)
    private readonly roleModel: Model<RoleDocument>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async findAll(query: RoleQueryDto): Promise<{ roles: IRole[]; total: number }> {
    const filter = this.buildFilter(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;
    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [docs, total] = await Promise.all([
      this.roleModel
        .find(filter)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.roleModel.countDocuments(filter).exec(),
    ]);

    return {
      roles: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }

  async findById(id: string): Promise<IRole | null> {
    const doc = await this.roleModel.findById(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async findBySlug(slug: string): Promise<IRole | null> {
    const doc = await this.roleModel.findOne({ slug }).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async create(dto: CreateRoleDto): Promise<IRole> {
    const doc = await this.roleModel.create({
      name: dto.name,
      slug: dto.slug,
      description: dto.description ?? null,
      capabilities: dto.capabilities ?? [],
    });

    return this.mapToEntity(doc);
  }

  async update(id: string, dto: UpdateRoleDto): Promise<IRole | null> {
    const doc = await this.roleModel
      .findByIdAndUpdate(id, dto, { new: true })
      .exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async deleteById(id: string): Promise<IRole | null> {
    const doc = await this.roleModel.findByIdAndDelete(id).exec();
    return doc ? this.mapToEntity(doc) : null;
  }

  async upsertBySlug(slug: string, input: UpsertRoleInput): Promise<IRole> {
    const doc = await this.roleModel
      .findOneAndUpdate(
        { slug },
        {
          $set: {
            name: input.name,
            slug,
            description: input.description ?? null,
            capabilities: input.capabilities ?? [],
            removable: input.removable ?? true,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.mapToEntity(doc);
  }

  async removeCapabilityFromAll(slug: string): Promise<void> {
    await this.roleModel.updateMany(
      { capabilities: slug },
      { $pull: { capabilities: slug } },
    );
  }

  async isRoleInUse(roleId: string): Promise<boolean> {
    const count = await this.connection.collection('users').countDocuments({
      role: new Types.ObjectId(roleId),
    });

    return count > 0;
  }

  private buildFilter(query: RoleQueryDto): Record<string, unknown> {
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

  private mapToEntity(doc: RoleDocument): IRole {
    return {
      id: String(doc._id),
      name: doc.name,
      slug: doc.slug,
      description: doc.description ?? null,
      capabilities: doc.capabilities ?? [],
      removable: doc.removable,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
