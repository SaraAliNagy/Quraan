/**
 * Shared user types for auth and profile responses.
 */
export type AuthenticatedUserRole = {
  id: string;
  name: string;
  slug: string;
  capabilities: string[];
};

export type User = {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  role: AuthenticatedUserRole;
  isActive?: boolean;
  address?: {
    city?: string;
    district?: string;
    street?: string;
    building?: string;
    floor?: string;
    apartment?: string;
    landmark?: string;
  } | null;
  status?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  createdBy?: string;
  modifiedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  modifiedAt?: string;
};

export type AuthenticatedUser = User;
