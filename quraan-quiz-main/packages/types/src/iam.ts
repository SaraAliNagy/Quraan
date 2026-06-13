export type UserAddress = {
  city?: string;
  district?: string;
  street?: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
};

export type Capability = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  removable: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type Role = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  capabilities: string[];
  removable: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type IamUserRole = {
  id: string;
  name: string;
  slug: string;
  capabilities: string[];
};

export type IamUser = {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: IamUserRole;
  address: UserAddress | null;
  isActive: boolean;
  status: string;
  isDeleted: boolean;
  deletedAt?: string;
  deletedBy?: string;
  createdBy: string;
  modifiedBy: string;
  createdAt: string;
  modifiedAt: string;
  country?: string | null;
};

export type IamQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  roleId?: string;
  isActive?: boolean;
  country?: string;
};

export type CreateRoleRequest = {
  name: string;
  slug: string;
  description?: string;
  capabilities?: string[];
};

export type UpdateRoleRequest = Partial<CreateRoleRequest>;

export type UpdateCapabilityRequest = {
  name?: string;
  slug?: string;
  description?: string;
};

export type CreateUserRequest = {
  name: string;
  phone?: string;
  email: string;
  password: string;
  roleId: string;
  address?: UserAddress;
};

export type UpdateUserRequest = {
  name?: string;
  phone?: string;
  email?: string;
  roleId?: string;
  isActive?: boolean;
  address?: UserAddress;
};

export type AdminResetPasswordRequest = {
  newPassword: string;
};
