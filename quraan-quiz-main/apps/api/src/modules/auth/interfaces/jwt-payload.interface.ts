export interface JwtPayloadRole {
  id: string;
  name: string;
  slug: string;
  capabilities: string[];
}

export interface JwtPayload {
  sub: string;
  phone: string | null;
  name: string;
  role: JwtPayloadRole;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}
