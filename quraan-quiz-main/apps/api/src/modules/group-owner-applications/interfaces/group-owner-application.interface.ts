import { GroupOwnerApplicationStatus } from '../schemas/group-owner-application.schema';

export interface IApplicationApplicant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
}

export interface IGroupOwnerApplication {
  id: string;
  user: IApplicationApplicant;
  message: string | null;
  applicationStatus: GroupOwnerApplicationStatus;
  reviewNote: string | null;
  reviewedAt: Date | null;
  createdAt?: Date;
}
