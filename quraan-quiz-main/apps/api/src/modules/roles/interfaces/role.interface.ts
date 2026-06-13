export interface IRole {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  capabilities: string[];
  removable: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
