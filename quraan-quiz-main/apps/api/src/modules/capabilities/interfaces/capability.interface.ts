export interface ICapability {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  removable: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
