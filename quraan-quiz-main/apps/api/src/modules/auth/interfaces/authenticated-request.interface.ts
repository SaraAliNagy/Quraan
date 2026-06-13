import { Request } from 'express';
import { JwtPayload } from './jwt-payload.interface';

/**
 * Request types used across auth-aware controller/guard code paths.
 *
 * Keep these in auth interfaces (not constants) because they are types,
 * and they depend on auth-specific JwtPayload.
 */
export type AuthenticatedRequest = Request & { user: JwtPayload };
export type MaybeAuthenticatedRequest = Request & { user?: JwtPayload };
