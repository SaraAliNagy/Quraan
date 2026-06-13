import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parsePhoneNumber } from 'libphonenumber-js/min';
import * as bcrypt from 'bcrypt';
import { QUARTERS, getSurahByNumber } from '@workspace/quran';
import { normalizeComparableText } from '@/common';
import { SYSTEM_CAPABILITIES, SYSTEM_ROLE_SLUGS } from '@/common/constants/iam.constant';
import { CapabilitiesRepository } from '@/modules/capabilities/capabilities.repository';
import { RolesRepository } from '@/modules/roles/roles.repository';
import { UsersRepository } from '@/modules/users/users.repository';
import { GroupsRepository } from '@/modules/groups';
import { QuestionTypesRepository } from '@/modules/question-types';
import { QuestionsRepository } from '@/modules/questions';
import { SettingsRepository } from '@/modules/settings';
import {
  IQuestionLocalizedText,
  QuestionFormat,
} from '@/modules/questions/interfaces/question.interface';

interface SeedCapability {
  name: string;
  slug: string;
  description: string;
}

interface SeedQuestionType {
  name: { ar: string; en: string };
}

interface SeedMockUser {
  name: string;
  phone: string;
  email: string;
  roleSlug: string;
}

const CAPABILITIES: SeedCapability[] = [
  {
    name: 'Access Dashboard',
    slug: SYSTEM_CAPABILITIES.DASHBOARD_ACCESS,
    description: 'Access the dashboard workspace.',
  },
  {
    name: 'Read Capabilities',
    slug: 'capabilities.read',
    description: 'View the list of capabilities.',
  },
  {
    name: 'Update Capabilities',
    slug: 'capabilities.update',
    description: 'Edit capability name and description.',
  },
  {
    name: 'Delete Capabilities',
    slug: 'capabilities.delete',
    description: 'Delete removable capabilities.',
  },
  {
    name: 'Read Roles',
    slug: 'roles.read',
    description: 'View roles and their assigned capabilities.',
  },
  {
    name: 'Create Roles',
    slug: 'roles.create',
    description: 'Create a new role.',
  },
  {
    name: 'Update Roles',
    slug: 'roles.update',
    description: 'Edit role name, description, or capabilities list.',
  },
  {
    name: 'Delete Roles',
    slug: 'roles.delete',
    description: 'Delete a removable role.',
  },
  {
    name: 'Read Users',
    slug: 'users.read',
    description: 'View user profiles.',
  },
  {
    name: 'Create Users',
    slug: 'users.create',
    description: 'Register a new user.',
  },
  {
    name: 'Update Users',
    slug: 'users.update',
    description: 'Edit user profile data.',
  },
  {
    name: 'Delete Users',
    slug: 'users.delete',
    description: 'Soft-delete a user.',
  },
  {
    name: 'Restore Users',
    slug: 'users.restore',
    description: 'Restore a soft-deleted user.',
  },
  {
    name: 'Read Question Types',
    slug: 'question-types.read',
    description: 'View question types.',
  },
  {
    name: 'Create Question Types',
    slug: 'question-types.create',
    description: 'Create a new question type.',
  },
  {
    name: 'Update Question Types',
    slug: 'question-types.update',
    description: 'Edit question type labels.',
  },
  {
    name: 'Delete Question Types',
    slug: 'question-types.delete',
    description: 'Delete unused question types.',
  },
  {
    name: 'List Questions',
    slug: SYSTEM_CAPABILITIES.QUESTIONS_LIST,
    description: 'View the questions list endpoint.',
  },
  {
    name: 'Read Questions',
    slug: SYSTEM_CAPABILITIES.QUESTIONS_READ,
    description: 'View question bank entries.',
  },
  {
    name: 'Create Questions',
    slug: 'questions.create',
    description: 'Create a new question.',
  },
  {
    name: 'Update Questions',
    slug: 'questions.update',
    description: 'Edit existing questions.',
  },
  {
    name: 'Delete Questions',
    slug: 'questions.delete',
    description: 'Soft-delete a question.',
  },
  {
    name: 'Restore Questions',
    slug: 'questions.restore',
    description: 'Restore a soft-deleted question.',
  },
  {
    name: 'Read Settings',
    slug: SYSTEM_CAPABILITIES.SETTINGS_READ,
    description: 'View general application settings.',
  },
  {
    name: 'Update Settings',
    slug: SYSTEM_CAPABILITIES.SETTINGS_UPDATE,
    description: 'Update general application settings.',
  },
  {
    name: 'Read Submissions',
    slug: SYSTEM_CAPABILITIES.SUBMISSIONS_READ,
    description: 'View quiz submissions across all users.',
  },
  {
    name: 'Delete Submissions',
    slug: SYSTEM_CAPABILITIES.SUBMISSIONS_DELETE,
    description: 'Soft-delete a quiz submission.',
  },
  {
    name: 'Read Analytics',
    slug: SYSTEM_CAPABILITIES.ANALYTICS_READ,
    description: 'View analytics dashboards and statistics.',
  },
  {
    name: 'Manage Groups',
    slug: SYSTEM_CAPABILITIES.GROUPS_MANAGE,
    description: 'Create and manage own groups, members, and scoped dashboards.',
  },
  {
    name: 'Review Group Owner Applications',
    slug: SYSTEM_CAPABILITIES.GROUP_APPLICATIONS_REVIEW,
    description: 'Approve or reject become-a-group-owner applications.',
  },
  {
    name: 'Read Groups',
    slug: SYSTEM_CAPABILITIES.GROUPS_READ,
    description: 'View all groups across owners in the IAM workspace.',
  },
  {
    name: 'Delete Groups',
    slug: SYSTEM_CAPABILITIES.GROUPS_DELETE,
    description: 'Delete any group as an administrator.',
  },
  {
    name: 'Super Capability',
    slug: SYSTEM_CAPABILITIES.SUPER,
    description: 'Grants full system access.',
  },
];

const CONTENT_EDITOR_ROLE_SLUG = 'content-editor';

const GROUP_OWNER_CAPABILITIES: string[] = [
  SYSTEM_CAPABILITIES.DASHBOARD_ACCESS,
  SYSTEM_CAPABILITIES.GROUPS_MANAGE,
  SYSTEM_CAPABILITIES.QUESTIONS_LIST,
];

const CONTENT_EDITOR_CAPABILITIES: string[] = [
  SYSTEM_CAPABILITIES.DASHBOARD_ACCESS,
  SYSTEM_CAPABILITIES.QUESTIONS_LIST,
  SYSTEM_CAPABILITIES.QUESTIONS_READ,
  'questions.create',
  'questions.update',
  'questions.delete',
  'questions.restore',
  'question-types.read',
  'question-types.create',
  'question-types.update',
  'question-types.delete',
];

const QUESTION_TYPES: SeedQuestionType[] = [
  { name: { ar: 'حفظ الآية', en: 'Verse Recall' } },
  { name: { ar: 'تجويد', en: 'Tajweed' } },
  { name: { ar: 'تفسير', en: 'Tafsir' } },
  { name: { ar: 'أسباب النزول', en: 'Revelation Context' } },
  { name: { ar: 'علوم القرآن', en: 'Quranic Sciences' } },
];

const MOCK_USERS: SeedMockUser[] = [
  {
    name: 'Mock Super Admin',
    phone: '+15550000001',
    email: 'mock.superadmin@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.SUPER_ADMIN,
  },
  {
    name: 'Content Editor One',
    phone: '+15550000002',
    email: 'editor.one@example.test',
    roleSlug: CONTENT_EDITOR_ROLE_SLUG,
  },
  {
    name: 'Content Editor Two',
    phone: '+15550000003',
    email: 'editor.two@example.test',
    roleSlug: CONTENT_EDITOR_ROLE_SLUG,
  },
  {
    name: 'Group Owner One',
    phone: '+15550000020',
    email: 'group.owner@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.GROUP_OWNER,
  },
  {
    name: 'End User One',
    phone: '+15550000004',
    email: 'user.one@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Two',
    phone: '+15550000005',
    email: 'user.two@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Three',
    phone: '+15550000006',
    email: 'user.three@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Four',
    phone: '+15550000007',
    email: 'user.four@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Five',
    phone: '+15550000008',
    email: 'user.five@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Six',
    phone: '+15550000009',
    email: 'user.six@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
  {
    name: 'End User Seven',
    phone: '+15550000010',
    email: 'user.seven@example.test',
    roleSlug: SYSTEM_ROLE_SLUGS.END_USER,
  },
];

const MOCK_USER_PASSWORD = 'Password123!';
const MOCK_QUESTION_COUNT = 2500;
const MOCK_QUESTION_SERIAL_START = 100000;

const QUESTION_LEVELS: Array<'easy' | 'medium' | 'hard'> = [
  'easy',
  'medium',
  'hard',
];

const QUESTION_FORMATS_CYCLE: QuestionFormat[] = [
  'yes_no',
  'single_choice',
  'multi_choice',
];

@Injectable()
export class SeederService {
  private readonly logger = new Logger(SeederService.name);
  private readonly BCRYPT_SALT_ROUNDS = 12;

  constructor(
    private readonly configService: ConfigService,
    private readonly capabilitiesRepository: CapabilitiesRepository,
    private readonly rolesRepository: RolesRepository,
    private readonly usersRepository: UsersRepository,
    private readonly questionTypesRepository: QuestionTypesRepository,
    private readonly questionsRepository: QuestionsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly groupsRepository: GroupsRepository,
  ) {}

  async run(): Promise<void> {
    this.logger.log('Starting database seed...');

    await this.seedCapabilities();
    const roleIdsBySlug = await this.seedRoles();
    await this.seedSuperAdminUser(roleIdsBySlug[SYSTEM_ROLE_SLUGS.SUPER_ADMIN]);
    await this.seedMockUsers(roleIdsBySlug);
    await this.seedSampleGroup();
    const questionTypeIds = await this.seedQuestionTypes();
    await this.seedMockQuestions(questionTypeIds);
    await this.seedGeneralSettings();
    await this.backfillCountry();

    this.logger.log('Database seed completed successfully');
  }

  private async backfillCountry(): Promise<void> {
    const updated = await this.usersRepository.backfillCountryFromPhone((phone) => {
      try {
        const parsed = parsePhoneNumber(phone);
        return parsed?.country ?? null;
      } catch {
        return null;
      }
    });
    if (updated > 0) {
      this.logger.log(`Backfilled country for ${updated} existing users`);
    }
  }

  private async seedGeneralSettings(): Promise<void> {
    await this.settingsRepository.findGeneralOrCreate();
    this.logger.log('Seeded general settings singleton');
  }

  private async seedCapabilities(): Promise<void> {
    for (const capability of CAPABILITIES) {
      await this.capabilitiesRepository.upsertBySlug(capability.slug, {
        name: capability.name,
        description: capability.description,
        removable: false,
      });
    }

    this.logger.log(`Seeded ${CAPABILITIES.length} capabilities`);
  }

  private async seedRoles(): Promise<Record<string, string>> {
    const superAdmin = await this.rolesRepository.upsertBySlug(
      SYSTEM_ROLE_SLUGS.SUPER_ADMIN,
      {
        name: 'Super Admin',
        description: 'System super administrator role',
        capabilities: [SYSTEM_CAPABILITIES.SUPER],
        removable: false,
      },
    );

    const contentEditor = await this.rolesRepository.upsertBySlug(
      CONTENT_EDITOR_ROLE_SLUG,
      {
        name: 'Content Editor',
        description: 'Manages question bank content and question types',
        capabilities: CONTENT_EDITOR_CAPABILITIES,
        removable: true,
      },
    );

    const endUser = await this.rolesRepository.upsertBySlug(
      SYSTEM_ROLE_SLUGS.END_USER,
      {
        name: 'End User',
        description: 'Default role assigned to self-registered users',
        capabilities: [SYSTEM_CAPABILITIES.QUESTIONS_LIST],
        removable: false,
      },
    );

    const groupOwner = await this.rolesRepository.upsertBySlug(
      SYSTEM_ROLE_SLUGS.GROUP_OWNER,
      {
        name: 'Group Owner',
        description: 'Creates and manages groups of end users with a scoped dashboard',
        capabilities: GROUP_OWNER_CAPABILITIES,
        removable: false,
      },
    );

    this.logger.log(
      'Seeded 4 roles (super-admin, content-editor, end-user, group-owner)',
    );

    return {
      [SYSTEM_ROLE_SLUGS.SUPER_ADMIN]: superAdmin.id,
      [CONTENT_EDITOR_ROLE_SLUG]: contentEditor.id,
      [SYSTEM_ROLE_SLUGS.END_USER]: endUser.id,
      [SYSTEM_ROLE_SLUGS.GROUP_OWNER]: groupOwner.id,
    };
  }

  private async seedSuperAdminUser(roleId: string): Promise<void> {
    const phone = this.configService.get<string>('seeder.adminPhone')?.trim();
    const password = this.configService.get<string>('seeder.adminPassword')?.trim();
    const email = this.configService.get<string>('seeder.adminEmail')?.trim();
    const name =
      this.configService.get<string>('seeder.adminName')?.trim() ||
      'Super Admin';

    if (!phone || !password || !email) {
      this.logger.warn(
        'SEED_ADMIN_PHONE/SEED_ADMIN_PASSWORD/SEED_ADMIN_EMAIL not provided — skipping env-based super admin user',
      );
      return;
    }

    const hashedPassword = await bcrypt.hash(
      password,
      this.BCRYPT_SALT_ROUNDS,
    );

    await this.usersRepository.upsertByPhone(phone, {
      name,
      phone,
      email,
      password: hashedPassword,
      roleId,
      address: null,
      isActive: true,
      createdBy: 'seeder-system',
      modifiedBy: 'seeder-system',
    });

    this.logger.log(`Seeded super admin user: ${phone}`);
  }

  private async seedMockUsers(
    roleIdsBySlug: Record<string, string>,
  ): Promise<void> {
    const hashedPassword = await bcrypt.hash(
      MOCK_USER_PASSWORD,
      this.BCRYPT_SALT_ROUNDS,
    );

    for (const user of MOCK_USERS) {
      const roleId = roleIdsBySlug[user.roleSlug];
      if (!roleId) {
        throw new Error(
          `Cannot seed mock user ${user.phone}: role ${user.roleSlug} not found`,
        );
      }

      await this.usersRepository.upsertByPhone(user.phone, {
        name: user.name,
        phone: user.phone,
        email: user.email,
        password: hashedPassword,
        roleId,
        address: null,
        isActive: true,
        createdBy: 'seeder-system',
        modifiedBy: 'seeder-system',
      });
    }

    this.logger.log(
      `Seeded ${MOCK_USERS.length} mock users (password: ${MOCK_USER_PASSWORD})`,
    );
  }

  /**
   * Seed one sample group owned by the mock Group Owner, with two active
   * members and one pending join request — so the group dashboards and the
   * member-management UI have data on first boot. Idempotent: skips entirely
   * once the owner already has at least one group.
   */
  private async seedSampleGroup(): Promise<void> {
    const owner = await this.usersRepository.findByEmail('group.owner@example.test');
    if (!owner) {
      this.logger.warn('Mock group owner not found — skipping sample group seed');
      return;
    }

    const ownerId = String(owner.id);
    const existingCount = await this.groupsRepository.ownedGroupCount(ownerId);
    if (existingCount > 0) {
      this.logger.log('Sample group already present — skipping');
      return;
    }

    const [memberOne, memberTwo, requester] = await Promise.all([
      this.usersRepository.findByEmail('user.one@example.test'),
      this.usersRepository.findByEmail('user.two@example.test'),
      this.usersRepository.findByEmail('user.three@example.test'),
    ]);

    const group = await this.groupsRepository.createGroup({
      name: 'Sample Study Circle',
      description: 'A seeded group for demoing the group owner workspace.',
      ownerId,
      createdBy: 'seeder-system',
    });

    for (const member of [memberOne, memberTwo]) {
      if (member) {
        await this.groupsRepository.upsertMembership({
          groupId: String(group.id),
          userId: String(member.id),
          status: 'active',
          requestedBy: 'owner',
          actorId: 'seeder-system',
        });
      }
    }

    if (requester) {
      await this.groupsRepository.upsertMembership({
        groupId: String(group.id),
        userId: String(requester.id),
        status: 'pending',
        requestedBy: 'user',
        actorId: 'seeder-system',
      });
    }

    this.logger.log('Seeded sample group with members and a pending request');
  }

  private async seedQuestionTypes(): Promise<string[]> {
    const ids: string[] = [];

    for (const type of QUESTION_TYPES) {
      const result = await this.questionTypesRepository.upsertByNormalizedName({
        name: type.name,
        normalizedNameAr: normalizeComparableText(type.name.ar),
        normalizedNameEn: normalizeComparableText(type.name.en),
      });
      ids.push(result.id);
    }

    this.logger.log(`Seeded ${QUESTION_TYPES.length} question types`);
    return ids;
  }

  private async seedMockQuestions(questionTypeIds: string[]): Promise<void> {
    if (questionTypeIds.length === 0) {
      throw new Error('Cannot seed questions without question types');
    }

    const totalQuarters = QUARTERS.length;
    let inserted = 0;
    const batchLogStep = 500;

    for (let i = 0; i < MOCK_QUESTION_COUNT; i += 1) {
      const serialNumber = MOCK_QUESTION_SERIAL_START + i;
      const format = QUESTION_FORMATS_CYCLE[i % QUESTION_FORMATS_CYCLE.length]!;
      const level = QUESTION_LEVELS[i % QUESTION_LEVELS.length]!;
      const questionTypeId =
        questionTypeIds[i % questionTypeIds.length] ?? questionTypeIds[0]!;
      const quarter = QUARTERS[i % totalQuarters]!;
      const surahNumber = quarter.surahNumbers[i % quarter.surahNumbers.length]!;
      const surah = getSurahByNumber(surahNumber);
      const surahLabel = surah
        ? { ar: surah.name.ar, en: surah.name.en }
        : { ar: `سورة ${surahNumber}`, en: `Surah ${surahNumber}` };

      const text: IQuestionLocalizedText = {
        ar: `سؤال تجريبي رقم ${serialNumber} من ${surahLabel.ar} (الجزء ${quarter.part}، الحزب ${quarter.hizb})`,
        en: `Mock question #${serialNumber} from ${surahLabel.en} (part ${quarter.part}, hizb ${quarter.hizb})`,
      };

      const variant = this.buildQuestionVariant(format, i);

      await this.questionsRepository.upsertBySerialNumber({
        serialNumber,
        format,
        level,
        part: quarter.part,
        hizb: quarter.hizb,
        quarter: quarter.number,
        surahNumber,
        questionTypeId,
        text,
        ...variant,
        createdBy: 'seeder-system',
        modifiedBy: 'seeder-system',
      });

      inserted += 1;
      if (inserted % batchLogStep === 0) {
        this.logger.log(
          `Seeded ${inserted}/${MOCK_QUESTION_COUNT} mock questions...`,
        );
      }
    }

    this.logger.log(`Seeded ${inserted} mock questions`);
  }

  private buildQuestionVariant(
    format: QuestionFormat,
    index: number,
  ): {
    options?: IQuestionLocalizedText[];
    correctAnswerIndex?: 0 | 1 | 2 | 3;
    correctAnswerIndices?: number[];
    correctBoolean?: boolean;
  } {
    if (format === 'yes_no') {
      return { correctBoolean: index % 2 === 0 };
    }

    if (format === 'single_choice') {
      const options: IQuestionLocalizedText[] = [
        { ar: 'الخيار الأول', en: 'Option A' },
        { ar: 'الخيار الثاني', en: 'Option B' },
        { ar: 'الخيار الثالث', en: 'Option C' },
        { ar: 'الخيار الرابع', en: 'Option D' },
      ];
      return {
        options,
        correctAnswerIndex: (index % 4) as 0 | 1 | 2 | 3,
      };
    }

    // multi_choice — alternate option-count between 3..6 for variety
    const optionCount = 3 + (index % 4);
    const labelsAr = [
      'الخيار الأول',
      'الخيار الثاني',
      'الخيار الثالث',
      'الخيار الرابع',
      'الخيار الخامس',
      'الخيار السادس',
    ];
    const labelsEn = [
      'Option A',
      'Option B',
      'Option C',
      'Option D',
      'Option E',
      'Option F',
    ];
    const options: IQuestionLocalizedText[] = Array.from(
      { length: optionCount },
      (_, optIdx) => ({
        ar: labelsAr[optIdx]!,
        en: labelsEn[optIdx]!,
      }),
    );

    // Deterministic 2..3 correct answers within range
    const correctCount = 2 + (index % Math.max(1, optionCount - 1) === 0 ? 1 : 0);
    const indices = new Set<number>();
    for (let k = 0; indices.size < Math.min(correctCount, optionCount); k += 1) {
      indices.add((index + k) % optionCount);
    }

    return {
      options,
      correctAnswerIndices: [...indices].sort((a, b) => a - b),
    };
  }
}
