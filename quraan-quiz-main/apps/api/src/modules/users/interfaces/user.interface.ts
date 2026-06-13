import { IBaseDocument } from '@/common';

export interface IUserAddress {
  city?: string;
  district?: string;
  street?: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
}

export interface IUserRole {
  id: string;
  name: string;
  slug: string;
  capabilities: string[];
}

export interface IUser extends IBaseDocument {
  name: string;
  phone: string | null;
  email: string;
  role: IUserRole;
  address: IUserAddress | null;
  isActive: boolean;
  googleId?: string | null;
  country?: string | null;
}

export interface IUserWithPassword extends IUser {
  password: string;
}
