import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { IUser, IUserAddress, IUserRole, IUserWithPassword } from './interfaces/user.interface';
import { UserQueryDto } from './dto/user-query.dto';

interface CreateUserInput {
  name: string;
  phone?: string | null;
  email: string;
  password: string;
  roleId: string;
  address?: IUserAddress | null;
  isActive?: boolean;
  googleId?: string | null;
  country?: string | null;
}

interface UpdateUserInput {
  name?: string;
  phone?: string;
  email?: string;
  roleId?: string;
  address?: IUserAddress;
  isActive?: boolean;
}

interface UpsertUserInput {
  name: string;
  phone: string;
  email: string;
  password: string;
  roleId: string;
  address?: IUserAddress | null;
  isActive?: boolean;
  createdBy?: string;
  modifiedBy?: string;
}

interface RoleRef {
  _id: unknown;
  name?: string;
  slug?: string;
  capabilities?: string[];
}

@Injectable()
export class UsersRepository implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersRepository.name);
  private readonly populateFields = [
    { path: 'role', select: 'name slug capabilities' },
  ];

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  /**
   * Reconcile MongoDB indexes with the schema on startup.
   *
   * Why this exists: Mongoose's autoIndex creates new indexes but never drops
   * orphaned ones. The earlier email index (`unique: true, sparse: true`)
   * still indexes documents whose email is `null`, which collides every time
   * an email-less user registers. The fix moved that constraint to a partial
   * unique index, but Mongoose alone won't drop the old definition. Calling
   * syncIndexes here drops indexes that no longer match the schema and
   * (re)creates the correct ones — idempotent and safe to run on every boot.
   */
  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.userModel.syncIndexes();
    } catch (error) {
      this.logger.error(
        `Failed to sync user indexes: ${(error as Error).message}`,
        (error as Error).stack,
      );
    }
  }

  async findAll(query: UserQueryDto): Promise<{ users: IUser[]; total: number }> {
    const filter = this.buildFilter(query);
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const skip = (page - 1) * pageSize;

    const sortBy = query.sortBy || 'createdAt';
    const sortDirection = query.sortDirection === 'asc' ? 1 : -1;

    const [docs, total] = await Promise.all([
      this.userModel
        .find(filter)
        .populate(this.populateFields)
        .sort({ [sortBy]: sortDirection })
        .skip(skip)
        .limit(pageSize)
        .exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);

    return {
      users: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }

  async findById(id: string): Promise<IUser | null> {
    const doc = await this.userModel
      .findOne({ _id: id, isDeleted: false })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async findRawById(id: string): Promise<Record<string, unknown> | null> {
    return this.userModel.findById(id).lean().exec() as Promise<Record<string, unknown> | null>;
  }

  /**
   * Batch-resolve user display names. Ignores ids that aren't valid ObjectIds
   * (e.g. the `"seeder-system"` sentinel on seeded rows). Returns id → name.
   */
  async findNamesByIds(ids: string[]): Promise<Map<string, string>> {
    const validIds = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) return new Map();

    const docs = await this.userModel
      .find({ _id: { $in: validIds } })
      .select('_id name')
      .lean()
      .exec();

    return new Map(docs.map((doc) => [String(doc._id), String(doc.name)]));
  }

  async findByPhone(phone: string): Promise<IUserWithPassword | null> {
    const doc = await this.userModel
      .findOne({ phone, isDeleted: false })
      .select('+password')
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToAuthEntity(doc) : null;
  }

  async findByGoogleId(googleId: string): Promise<IUser | null> {
    const doc = await this.userModel
      .findOne({ googleId })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async linkGoogleId(userId: string, googleId: string): Promise<void> {
    await this.userModel.updateOne({ _id: userId }, { googleId }).exec();
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const doc = await this.userModel
      .findOne({ email: email.toLowerCase(), isDeleted: false })
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async findByIdentifier(
    identifier: string,
  ): Promise<IUserWithPassword | null> {
    const trimmed = identifier.trim();
    const query = trimmed.includes('@')
      ? { email: trimmed.toLowerCase(), isDeleted: false }
      : { phone: trimmed, isDeleted: false };

    const doc = await this.userModel
      .findOne(query)
      .select('+password')
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToAuthEntity(doc) : null;
  }

  async create(input: CreateUserInput, createdBy: string): Promise<IUser> {
    const payload: Record<string, unknown> = {
      name: input.name,
      phone: input.phone ?? null,
      email: input.email.toLowerCase().trim(),
      password: input.password,
      role: input.roleId,
      address: input.address ?? null,
      isActive: input.isActive ?? true,
      createdBy,
      modifiedBy: createdBy,
    };

    if (input.googleId != null) {
      payload.googleId = input.googleId;
    }
    if (input.country != null) {
      payload.country = input.country;
    }

    const doc = await this.userModel.create(payload);
    const populated = await doc.populate(this.populateFields);
    return this.mapToEntity(populated);
  }

  async update(
    id: string,
    input: UpdateUserInput,
    modifiedBy: string,
  ): Promise<IUser | null> {
    const updateData: Record<string, unknown> = {
      modifiedBy,
    };

    if (input.name !== undefined) updateData.name = input.name;
    if (input.phone !== undefined) updateData.phone = input.phone;
    if (input.email !== undefined) updateData.email = input.email.toLowerCase();
    if (input.roleId !== undefined) updateData.role = input.roleId;
    if (input.address !== undefined) updateData.address = input.address;
    if (input.isActive !== undefined) updateData.isActive = input.isActive;

    const doc = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        updateData,
        { new: true },
      )
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    await this.userModel.updateOne({ _id: id }, { password: hashedPassword }).exec();
  }

  async softDelete(id: string, deletedBy: string): Promise<IUser | null> {
    const doc = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: false },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
          modifiedBy: deletedBy,
        },
        { new: true },
      )
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  async restore(id: string, modifiedBy: string): Promise<IUser | null> {
    const doc = await this.userModel
      .findOneAndUpdate(
        { _id: id, isDeleted: true },
        {
          isDeleted: false,
          deletedAt: null,
          deletedBy: null,
          modifiedBy,
        },
        { new: true },
      )
      .populate(this.populateFields)
      .exec();

    return doc ? this.mapToEntity(doc) : null;
  }

  /**
   * Backfill: set `country` on every user that has a phone but no country yet.
   * Safe to run repeatedly — only touches documents where country is null/missing.
   * Returns the number of documents updated.
   */
  async backfillCountryFromPhone(
    resolver: (phone: string) => string | null,
  ): Promise<number> {
    const docs = await this.userModel
      .find({ phone: { $type: 'string' }, $or: [{ country: null }, { country: { $exists: false } }] })
      .select('_id phone')
      .lean()
      .exec();

    let updated = 0;
    for (const doc of docs) {
      const country = resolver(doc.phone as string);
      if (country) {
        await this.userModel.updateOne({ _id: doc._id }, { $set: { country } });
        updated++;
      }
    }
    return updated;
  }

  async upsertByPhone(phone: string, input: UpsertUserInput): Promise<IUser> {
    const now = new Date();
    const modifiedBy = input.modifiedBy ?? 'seeder-system';
    const createdBy = input.createdBy ?? 'seeder-system';

    const setOps: Record<string, unknown> = {
      name: input.name,
      phone: input.phone,
      email: input.email.toLowerCase().trim(),
      password: input.password,
      role: input.roleId,
      address: input.address ?? null,
      isActive: input.isActive ?? true,
      isDeleted: false,
      deletedAt: null,
      deletedBy: null,
      modifiedBy,
      modifiedAt: now,
    };

    const update: Record<string, unknown> = {
      $set: setOps,
      $setOnInsert: {
        status: 'active',
        createdBy,
        createdAt: now,
      },
    };

    const doc = await this.userModel
      .findOneAndUpdate({ phone }, update, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      })
      .populate(this.populateFields)
      .exec();

    return this.mapToEntity(doc);
  }

  private buildFilter(query: UserQueryDto): Record<string, unknown> {
    const filter: Record<string, unknown> = { isDeleted: false };

    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { phone: { $regex: query.search, $options: 'i' } },
        { email: { $regex: query.search, $options: 'i' } },
      ];
    }

    if (query.roleId) {
      filter.role = query.roleId;
    }

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.country) {
      filter.country = query.country;
    }

    return filter;
  }

  private mapToEntity(doc: UserDocument): IUser {
    return {
      id: String(doc._id),
      name: doc.name,
      phone: doc.phone,
      email: doc.email,
      role: this.mapRole(doc.role),
      address: this.mapAddress(doc.address),
      isActive: doc.isActive,
      googleId: doc.googleId ?? null,
      country: doc.country ?? null,
      status: doc.status,
      isDeleted: doc.isDeleted,
      deletedAt: doc.deletedAt ?? undefined,
      deletedBy: doc.deletedBy ?? undefined,
      createdBy: doc.createdBy,
      modifiedBy: doc.modifiedBy,
      createdAt: doc.createdAt,
      modifiedAt: doc.modifiedAt,
    };
  }

  private mapToAuthEntity(doc: UserDocument): IUserWithPassword {
    return {
      ...this.mapToEntity(doc),
      password: doc.password,
    };
  }

  private mapRole(role: unknown): IUserRole {
    const roleRef = role as RoleRef | string | null | undefined;

    if (!roleRef || typeof roleRef === 'string') {
      return {
        id: roleRef ?? '',
        name: '',
        slug: '',
        capabilities: [],
      };
    }

    return {
      id: String(roleRef._id),
      name: roleRef.name ?? '',
      slug: roleRef.slug ?? '',
      capabilities: roleRef.capabilities ?? [],
    };
  }

  private mapAddress(address: unknown): IUserAddress | null {
    if (!address || typeof address !== 'object') {
      return null;
    }

    const source = address as Record<string, unknown>;
    const mapped: IUserAddress = {};

    if (typeof source.city === 'string' && source.city) mapped.city = source.city;
    if (typeof source.district === 'string' && source.district) {
      mapped.district = source.district;
    }
    if (typeof source.street === 'string' && source.street) mapped.street = source.street;
    if (typeof source.building === 'string' && source.building) {
      mapped.building = source.building;
    }
    if (typeof source.floor === 'string' && source.floor) mapped.floor = source.floor;
    if (typeof source.apartment === 'string' && source.apartment) {
      mapped.apartment = source.apartment;
    }
    if (typeof source.landmark === 'string' && source.landmark) {
      mapped.landmark = source.landmark;
    }

    return Object.keys(mapped).length ? mapped : null;
  }
}
