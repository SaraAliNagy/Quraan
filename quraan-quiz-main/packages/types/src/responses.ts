import type { ApiPaginatedResponse, BaseResponse } from "./base";
import type { AuthPayload, AuthTokens } from "./auth";
import type { AuthenticatedUser } from "./user";
import type { Capability, IamUser, Role } from "./iam";

/**
 * Common API response aliases for convenience in clients.
 */
export type AuthResponse = BaseResponse<AuthPayload>;
export type RefreshResponse = BaseResponse<AuthTokens>;
export type UserResponse = BaseResponse<AuthenticatedUser>;
export type IamUsersResponse = ApiPaginatedResponse<IamUser>;
export type RolesResponse = ApiPaginatedResponse<Role>;
export type CapabilitiesResponse = ApiPaginatedResponse<Capability>;
