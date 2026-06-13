# Phase 2 — Implementation Plan
## NestJS Backend Template: Identity & Access Management

**Version:** 1.0.0
**Date:** February 2026
**Status:** Approved for Implementation
**Phase:** Phase 2 — Capabilities · Roles · Users · Auth Integration · Seeding

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Module Dependency Map](#2-module-dependency-map)
3. [Capabilities Module](#3-capabilities-module)
4. [Roles Module](#4-roles-module)
5. [Users Module](#5-users-module)
6. [Auth Module — Integration](#6-auth-module--integration)
7. [Database Seeder](#7-database-seeder)
8. [Localization Keys to Add](#8-localization-keys-to-add)
9. [Implementation Checklist](#9-implementation-checklist)
10. [Key Architectural Decisions](#10-key-architectural-decisions)

---

## 1. Executive Summary

Phase 1 delivered all foundational infrastructure: configuration, database connections, authentication skeleton, audit logging, interceptors, guards, localization, and documentation.

Phase 2 adds the Identity and Access Management (IAM) layer. It replaces the stub user schema with a full user model, introduces atomic capabilities and grouped roles, integrates them into the existing JWT and guard infrastructure, and delivers a one-time database seeder that bootstraps the system with a working super admin.

> **Important:** The existing `AuthGuard` and `CapabilitiesGuard` require NO changes to their core logic. They already consume capability slugs from the JWT payload. This phase wires up the data that flows into those slugs.

---

## 2. Module Dependency Map

The four modules must be implemented in strict dependency order. Each module depends on everything above it.

| Module | Depends On |
|---|---|
| Capabilities | None — foundational module, no upstream dependencies. |
| Roles | Capabilities — a Role embeds an array of Capability slugs. |
| Users | Roles — a User references a Role by ObjectId (populated on read). |
| Auth | Users — login, refresh, /me all query the User collection. |
| Seeder | All four modules above — seeds caps, roles, and the super admin user. |

> **Implementation order: Capabilities → Roles → Users → Auth integration → Seeder.** Do not jump ahead; each layer requires the layer below it to be in place first.

---

## 3. Capabilities Module

### 3.1 Purpose

A Capability is the atomic unit of permission in the system. Every protected API endpoint declares which capability slug is required to call it. The `CapabilitiesGuard` (already implemented) reads the `@Capabilities()` decorator and validates the slugs against the list embedded in the JWT.

Capabilities are developer-defined and seeded — end users cannot create them. The slug is the stable, code-level identifier and must never change once deployed.

### 3.2 Schema

> **Capabilities do NOT extend `BaseSchema`.** They are seeded system data — they do not need soft-delete, `createdBy`, `modifiedBy`, or `status` fields. Use a plain `@Schema()` class.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | `String` | Yes | Human-readable label shown in dashboards (e.g. `"Create User"`). |
| `slug` | `String` | Yes | Code-level identifier, format: `module.action` (e.g. `users.create`). Unique index. |
| `description` | `String` | No | One-sentence explanation of what this capability permits. |
| `removable` | `Boolean` | Yes | Default: `false`. When `false`, the delete API rejects and slug is immutable. |

### 3.3 Business Rules

- Slug format is enforced with a regex validator: `/^[a-z]+\.[a-z]+(\.[a-z]+)*$/` — lowercase only, dot-separated.
- Slug is unique across the entire collection (unique index).
- When `removable` is `false`: `DELETE` returns `400` with `errorCode: OPERATION_NOT_ALLOWED`.
- When `removable` is `false`: `PATCH` rejects any attempt to change the `slug` field.
- When `removable` is `true`: the capability can be fully deleted or have its slug updated.
- There is no `POST` endpoint — all capabilities are created via the seeder. The API only exposes read, update (name/description only), and delete (for removable ones).

### 3.4 API Endpoints

| Method | Endpoint | Capability Required | Auth | Description |
|---|---|---|---|---|
| `GET` | `/capabilities` | `capabilities.read` | Required | List all capabilities (paginated). |
| `GET` | `/capabilities/:id` | `capabilities.read` | Required | Get a single capability by ID. |
| `PATCH` | `/capabilities/:id` | `capabilities.update` | Required | Update name/description. Slug blocked if `removable=false`. |
| `DELETE` | `/capabilities/:id` | `capabilities.delete` | Required | Delete. Rejected if `removable=false`. |

### 3.5 File Structure

```
src/modules/capabilities/
├── dto/
│   ├── update-capability.dto.ts
│   └── capability-query.dto.ts
├── interfaces/
│   └── capability.interface.ts
├── schemas/
│   └── capability.schema.ts
├── capabilities.repository.ts
├── capabilities.service.ts
├── capabilities.controller.ts
├── capabilities.module.ts
└── index.ts
```

### 3.6 Seed Capabilities

All capabilities below have `removable: false`. Slugs are the source of truth used in `@Capabilities()` decorators throughout the codebase.

| Slug | Description |
|---|---|
| `capabilities.read` | View the list of capabilities. |
| `capabilities.update` | Edit capability name and description. |
| `capabilities.delete` | Delete removable capabilities. |
| `roles.read` | View roles and their assigned capabilities. |
| `roles.create` | Create a new role. |
| `roles.update` | Edit role name, description, or capabilities list. |
| `roles.delete` | Delete a removable role. |
| `users.read` | View user profiles. |
| `users.create` | Register a new user. |
| `users.update` | Edit user profile data. |
| `users.delete` | Soft-delete a user. |
| `users.restore` | Restore a soft-deleted user. |
| `super` | Grants full system access. Checked by `CapabilitiesGuard` as a wildcard — bypasses all other capability checks. |

---

## 4. Roles Module

### 4.1 Purpose

A Role is a named, reusable bundle of capability slugs. Instead of assigning individual capabilities to each user, an administrator creates a role with the desired capability set and assigns that role to users.

Roles are **not** used directly in the authorization flow — the guard validates individual capability slugs from the JWT. Roles are a management convenience layer, not an authorization primitive.

### 4.2 Schema

> **Roles do NOT extend `BaseSchema`.** Same reasoning as Capabilities — they are system configuration data, not user-generated content.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | `String` | Yes | Human-readable role label (e.g. `"Operations Manager"`). |
| `slug` | `String` | Yes | Code-level identifier (e.g. `"operations-manager"`). Unique index. |
| `description` | `String` | No | Explains the purpose of this role. |
| `capabilities` | `String[]` | Yes | Array of capability **slugs** this role grants. Default: `[]`. |
| `removable` | `Boolean` | Yes | Default: `true`. System roles (e.g. `super-admin`) are `false`. |

### 4.3 Business Rules

- Slug format enforced with regex: `/^[a-z]+(-[a-z]+)*$/` — lowercase, hyphen-separated.
- Slug is unique. When `removable` is `false`, slug is immutable.
- `capabilities` stores slugs (strings), not ObjectId references. This avoids a join on every login and keeps the JWT payload self-contained.
- When a capability is deleted, it must be removed from all roles that contain it. `CapabilitiesService.delete()` calls `RolesService.removeCapabilityFromAllRoles(slug)` before completing deletion.
- When `removable` is `false`: `DELETE` returns `400` with `errorCode: OPERATION_NOT_ALLOWED`.
- When `removable` is `false`: the `capabilities` array may still be freely modified (adding/removing caps from super-admin role is allowed). Only the `slug` is immutable.
- Before deleting a role, the service must verify no user currently has it assigned. Deleting an in-use role returns `400` with `errorCode: OPERATION_NOT_ALLOWED`.

### 4.4 API Endpoints

| Method | Endpoint | Capability Required | Auth | Description |
|---|---|---|---|---|
| `GET` | `/roles` | `roles.read` | Required | List all roles (paginated). |
| `GET` | `/roles/:id` | `roles.read` | Required | Get a single role with its capabilities. |
| `POST` | `/roles` | `roles.create` | Required | Create a new role. |
| `PATCH` | `/roles/:id` | `roles.update` | Required | Update name, description, or capabilities. Slug blocked if `removable=false`. |
| `DELETE` | `/roles/:id` | `roles.delete` | Required | Delete. Rejected if `removable=false` or assigned to any user. |

### 4.5 File Structure

```
src/modules/roles/
├── dto/
│   ├── create-role.dto.ts
│   ├── update-role.dto.ts
│   └── role-query.dto.ts
├── interfaces/
│   └── role.interface.ts
├── schemas/
│   └── role.schema.ts
├── roles.repository.ts
├── roles.service.ts
├── roles.controller.ts
├── roles.module.ts
└── index.ts
```

### 4.6 Seed Roles

The seeder creates one system role on first run:

| Slug | Name | Capabilities | Removable |
|---|---|---|---|
| `super-admin` | Super Admin | `["super"]` | `false` |

All other roles are created by administrators through the API after the system is running.

---

## 5. Users Module

### 5.1 Purpose

The Users module is the single source of truth for all human actors in the system. It **replaces** the stub User schema from the auth template entirely. All user types — admins, operators, staff — share this one collection and are differentiated purely by their assigned role.

### 5.2 Schema

> **Users DO extend `BaseSchema`.** Users are operational data — they need soft-delete (`isDeleted`, `deletedAt`, `deletedBy`), audit fields (`createdBy`, `modifiedBy`), and `status`.

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | `String` | Yes | Full display name of the user. |
| `phone` | `String` | Yes | E.164 format (`+20XXXXXXXXXX`). Unique index. Primary login identifier. |
| `email` | `String` | No | Optional. Sparse unique index (allows multiple `null` values). |
| `password` | `String` | Yes | bcrypt hash (12 salt rounds). Never returned in API responses. |
| `role` | `ObjectId → Role` | Yes | Reference to a Role document. Populated on every read. |
| `address.city` | `String` | No | City name. |
| `address.district` | `String` | No | District or neighbourhood. |
| `address.street` | `String` | No | Street name. |
| `address.building` | `String` | No | Building name or number. |
| `address.floor` | `String` | No | Floor number. |
| `address.apartment` | `String` | No | Apartment number. |
| `address.landmark` | `String` | No | Nearby landmark for delivery context. |
| `isActive` | `Boolean` | Yes | Default: `true`. Set to `false` to suspend without deleting. |

### 5.3 Business Rules

- Phone number is the unique login identifier. Validated as E.164 using `@Matches(/^\+[1-9]\d{7,14}$/)`.
- Email, if provided, must be unique. Use a **sparse** index so that `null` values do not conflict.
- Password is hashed with bcrypt at 12 rounds before storing. The raw password must never be logged or returned.
- The `password` field is excluded from all API responses using `@Exclude()` in the serialization DTO.
- `address` is a nested embedded document — all sub-fields are optional. Do not create a separate collection.
- Soft-delete is used for removal (consistent with the template pattern). A restore endpoint is provided.
- `isActive` controls whether the user can log in. The auth service checks both `isActive` and `isDeleted` before issuing tokens.

### 5.4 API Endpoints

| Method | Endpoint | Capability Required | Auth | Description |
|---|---|---|---|---|
| `GET` | `/users` | `users.read` | Required | List all users (paginated). Role is populated. |
| `GET` | `/users/:id` | `users.read` | Required | Get a single user with role and resolved capabilities. |
| `POST` | `/users` | `users.create` | Required | Create a new user (admin-initiated). |
| `PATCH` | `/users/:id` | `users.update` | Required | Update profile fields. |
| `DELETE` | `/users/:id` | `users.delete` | Required | Soft-delete the user. |
| `POST` | `/users/:id/restore` | `users.restore` | Required | Restore a soft-deleted user. |

> **Note:** `POST /users` is for admin-initiated user creation. Self-registration goes through `POST /auth/register` (covered in section 6).

### 5.5 The IUser Interface

The repository's `mapToEntity()` produces an `IUser` that includes the fully populated role and its capabilities. This is the canonical user shape used everywhere in the system.

```typescript
interface IUser extends IBaseDocument {
  name: string;
  phone: string;
  email: string | null;
  role: IUserRole;
  address: IUserAddress | null;
  isActive: boolean;
}

interface IUserRole {
  id: string;
  name: string;
  slug: string;
  capabilities: string[]; // array of slugs
}

interface IUserAddress {
  city?: string;
  district?: string;
  street?: string;
  building?: string;
  floor?: string;
  apartment?: string;
  landmark?: string;
}
```

### 5.6 File Structure

```
src/modules/users/
├── dto/
│   ├── create-user.dto.ts
│   ├── update-user.dto.ts
│   └── user-query.dto.ts
├── interfaces/
│   └── user.interface.ts
├── schemas/
│   └── user.schema.ts
├── users.repository.ts
├── users.service.ts
├── users.controller.ts
├── users.module.ts
└── index.ts
```

---

## 6. Auth Module — Integration

### 6.1 What Changes

The existing auth module is **modified, not rewritten**. The session and refresh token infrastructure stays as-is. Changes are limited to:

- The User schema import comes from the Users module, not from `auth/schemas/`.
- The auth service's `login` and `register` methods query via `UsersRepository`.
- The JWT payload is updated to carry the full role object with capability slugs.
- The `/me` endpoint returns the full `IUser` shape.
- `buildAuthenticatedUser()` is updated to populate role and capabilities.
- `CapabilitiesGuard` receives one additional `super` wildcard check.

### 6.2 Updated JWT Payload

```typescript
interface JwtPayload {
  sub: string;       // userId
  phone: string;
  name: string;
  role: {
    id: string;
    name: string;
    slug: string;
    capabilities: string[]; // array of slugs
  };
}
```

### 6.3 Super Admin Wildcard

Add this check to `capabilities.guard.ts` **before** the existing slug validation logic:

```typescript
const caps: string[] = user.role?.capabilities ?? [];
if (caps.includes('super')) return true; // wildcard — bypass all checks
```

This is the **only change** needed in the guard. No other guard logic changes.

### 6.4 Login Flow

1. Client sends `POST /auth/login` with `{ phone, password }`.
2. `AuthService` calls `UsersRepository.findByPhone(phone)`.
3. If user not found → throw `UnauthorizedException('errors.auth.invalidCredentials')`.
4. If `user.isDeleted` or `!user.isActive` → throw `UnauthorizedException('errors.auth.accountDisabled')`.
5. Compare plain password against `user.password` hash using `bcrypt.compare()`.
6. If no match → throw `UnauthorizedException('errors.auth.invalidCredentials')`.
7. Build JWT payload from the user object (`sub`, `phone`, `name`, `role` with `capabilities`).
8. Create session record, sign access + refresh tokens, return auth response.

### 6.5 Register Flow

`POST /auth/register` accepts `{ name, phone, password, roleId }`. This is a `@Public()` endpoint.

1. Validate that `phone` is not already taken → `errors.users.phoneTaken`.
2. Validate that `roleId` exists → `errors.roles.notFound`.
3. Hash the password with bcrypt (12 rounds).
4. Create the user via `UsersRepository.create()`.
5. Build and return the auth response the same way as login.

### 6.6 /me Endpoint

The `/me` endpoint fetches fresh data from the Users collection — it does not reconstruct the user from the JWT:

```typescript
// auth.service.ts
async getMe(userId: string): Promise<IUser> {
  const user = await this.usersRepository.findById(userId);
  if (!user) throw new NotFoundException('errors.auth.userNotFound');
  return user;
}
```

### 6.7 Files Modified

| File | Change |
|---|---|
| `src/modules/auth/auth.service.ts` | Update `login`, `register`, `getMe`. |
| `src/modules/auth/interfaces/jwt-payload.interface.ts` | Update payload shape to include `role` object. |
| `src/modules/auth/guards/capabilities.guard.ts` | Add `super` wildcard check. |
| `src/modules/auth/schemas/user.schema.ts` | **DELETE** — replaced by Users module schema. |
| `src/modules/auth/auth.module.ts` | Import `UsersModule`, remove inline user schema registration. |

---

## 7. Database Seeder

### 7.1 Purpose

The seeder is a one-time script that bootstraps a fresh database with the minimum data required to operate the system. It is **idempotent** — running it twice must not create duplicates (use upsert by slug/phone).

The seeder is **not** part of the application startup. It is invoked manually by the developer or by the deployment pipeline on first deploy.

### 7.2 What the Seeder Creates

In this exact order:

1. All capability documents (from Section 3.6). Upsert by `slug`.
2. The `super-admin` role with `removable: false` and `capabilities: ['super']`. Upsert by `slug`.
3. The super admin user with phone/password/name from environment variables. Upsert by `phone`.

### 7.3 Environment Variables

Add these to `.env.example`:

| Variable | Purpose |
|---|---|
| `SEED_ADMIN_PHONE` | Phone number of the super admin user (E.164 format). |
| `SEED_ADMIN_PASSWORD` | Plain-text password — the seeder hashes it before storing. |
| `SEED_ADMIN_NAME` | Display name for the super admin. Default: `"Super Admin"`. |

### 7.4 Seeder Architecture

The seeder is a **standalone NestJS application context**. It bootstraps a `SeederModule`, resolves services, runs the seed logic, and exits cleanly. This gives it access to all injected services without duplicating config or DB connection code.

```typescript
// src/seeder/seeder.ts
const app = await NestFactory.createApplicationContext(SeederModule);
const seederService = app.get(SeederService);
await seederService.run();
await app.close();
process.exit(0);
```

`SeederModule` imports: `ConfigModule`, `DatabaseModule`, `CapabilitiesModule`, `RolesModule`, `UsersModule`.

`SeederService` is injected with `CapabilitiesRepository`, `RolesRepository`, and `UsersRepository` to perform direct upserts without triggering business-layer validations.

### 7.5 File Structure

```
src/seeder/
├── seeder.module.ts
├── seeder.service.ts
└── seeder.ts          ← entry point
```

### 7.6 npm Script

Add to `package.json`:

```json
"seed": "ts-node -r tsconfig-paths/register src/seeder/seeder.ts"
```

Run with:

```bash
npm run seed
```

---

## 8. Localization Keys to Add

All keys below must be added to **both** `src/common/i18n/locales/en.ts` and `src/common/i18n/locales/ar.ts` before implementation begins.

### Capabilities

| Key | English Value |
|---|---|
| `capabilities.read.success` | Capabilities retrieved successfully |
| `capabilities.get.success` | Capability retrieved successfully |
| `capabilities.update.success` | Capability updated successfully |
| `capabilities.delete.success` | Capability deleted successfully |
| `errors.capabilities.notFound` | Capability not found |
| `errors.capabilities.notRemovable` | This capability cannot be deleted |
| `errors.capabilities.slugImmutable` | Slug cannot be changed for a non-removable capability |

### Roles

| Key | English Value |
|---|---|
| `roles.read.success` | Roles retrieved successfully |
| `roles.get.success` | Role retrieved successfully |
| `roles.create.success` | Role created successfully |
| `roles.update.success` | Role updated successfully |
| `roles.delete.success` | Role deleted successfully |
| `errors.roles.notFound` | Role not found |
| `errors.roles.notRemovable` | This role cannot be deleted |
| `errors.roles.inUse` | Cannot delete a role that is assigned to users |
| `errors.roles.slugImmutable` | Slug cannot be changed for a non-removable role |

### Users

| Key | English Value |
|---|---|
| `users.read.success` | Users retrieved successfully |
| `users.get.success` | User retrieved successfully |
| `users.create.success` | User created successfully |
| `users.update.success` | User updated successfully |
| `users.delete.success` | User deleted successfully |
| `users.restore.success` | User restored successfully |
| `errors.users.notFound` | User not found |
| `errors.users.phoneTaken` | Phone number is already in use |
| `errors.users.emailTaken` | Email address is already in use |

### Auth (additions)

| Key | English Value |
|---|---|
| `errors.auth.accountDisabled` | This account has been disabled |

---

## 9. Implementation Checklist

Work through phases in order. Do not start the next phase until the current one compiles and its basic routes respond correctly.

### Phase 2A — Capabilities Module

- [x] Create `capability.schema.ts` — plain `@Schema()`, no `BaseSchema` extension.
- [x] Create `capability.interface.ts` with `ICapability`.
- [x] Create `update-capability.dto.ts` — expose `name`, `description`, `slug` (slug conditionally blocked in service).
- [x] Create `capability-query.dto.ts` — extends `BaseQueryOptionsDto`.
- [x] Create `capabilities.repository.ts` — with `mapToEntity()`, `findBySlug()`, `upsertBySlug()`.
- [x] Create `capabilities.service.ts` — enforce `removable` flag on delete and slug update.
- [x] Create `capabilities.controller.ts` — apply `@Capabilities()` decorators per endpoint.
- [x] Create `capabilities.module.ts` — export `CapabilitiesService` and `CapabilitiesRepository`.
- [x] Register `CapabilitiesModule` in `app.module.ts`.
- [x] Add all capabilities localization keys to `en.ts` and `ar.ts`.

### Phase 2B — Roles Module

- [x] Create `role.schema.ts` — plain `@Schema()`, `capabilities` field as `[String]`.
- [x] Create `role.interface.ts` with `IRole`.
- [x] Create `create-role.dto.ts`, `update-role.dto.ts`, `role-query.dto.ts`.
- [x] Create `roles.repository.ts` — with `mapToEntity()`, `findBySlug()`, `upsertBySlug()`, `removeCapabilityFromAll(slug)`, `isRoleInUse(id)`.
- [x] Create `roles.service.ts` — enforce `removable` flag, in-use check on delete, expose `removeCapabilityFromAllRoles()`.
- [x] Create `roles.controller.ts` — apply `@Capabilities()` decorators per endpoint.
- [x] Create `roles.module.ts` — export `RolesService` and `RolesRepository`.
- [x] Register `RolesModule` in `app.module.ts`.
- [x] Update `CapabilitiesService.delete()` to call `RolesService.removeCapabilityFromAllRoles(slug)` before deleting the capability document.
- [x] Add all roles localization keys to `en.ts` and `ar.ts`.

### Phase 2C — Users Module

- [x] Create `user.schema.ts` — extends `BaseSchema`, `address` as an embedded sub-document, `role` as `ObjectId` ref to `Role`, sparse unique index on `email`.
- [x] Create `user.interface.ts` with `IUser`, `IUserRole`, `IUserAddress`.
- [x] Create `create-user.dto.ts` — include `name`, `phone`, `email?`, `password`, `roleId`, `address?`.
- [x] Create `update-user.dto.ts` — all fields optional, no `password` field (separate flow if needed later).
- [x] Create `user-query.dto.ts` — extends `BaseQueryOptionsDto`.
- [x] Create `users.repository.ts` — `mapToEntity()` populates `role` and flattens `capabilities` to string array. Add `findByPhone(phone)`, `findByEmail(email)`, `upsertByPhone()`.
- [x] Create `users.service.ts` — phone uniqueness check, sparse email uniqueness check, bcrypt hash on create, `isActive`/`isDeleted` enforcement.
- [x] Create `users.controller.ts` — apply `@Capabilities()` decorators per endpoint.
- [x] Create `users.module.ts` — export `UsersService` and `UsersRepository`.
- [x] Register `UsersModule` in `app.module.ts`.
- [x] Add all users localization keys to `en.ts` and `ar.ts`.

### Phase 2D — Auth Integration

- [x] Update `jwt-payload.interface.ts` — add `role: { id, name, slug, capabilities }` to payload shape.
- [x] Update `capabilities.guard.ts` — add `super` wildcard check before slug validation.
- [x] Update `auth.service.ts` — `login` queries by phone, checks `isActive`/`isDeleted`, builds updated JWT payload.
- [x] Update `auth.service.ts` — `register` accepts `roleId`, creates user via `UsersRepository`.
- [x] Update `auth.service.ts` — `getMe` fetches fresh `IUser` from `UsersRepository.findById()`.
- [x] Delete `src/modules/auth/schemas/user.schema.ts`.
- [x] Update `auth.module.ts` — import `UsersModule`, remove inline user schema `MongooseModule.forFeature`.
- [x] Add `errors.auth.accountDisabled` key to `en.ts` and `ar.ts`.
- [x] Test: login with super admin credentials, verify JWT contains role + capabilities, verify `/me` returns full user shape.

### Phase 2E — Seeder

- [x] Create `src/seeder/seeder.module.ts` — import `ConfigModule`, `DatabaseModule`, `CapabilitiesModule`, `RolesModule`, `UsersModule`.
- [x] Create `src/seeder/seeder.service.ts` — implement `run()` with ordered upsert logic for caps → role → user.
- [x] Create `src/seeder/seeder.ts` — entry point using `NestFactory.createApplicationContext`.
- [x] Add `SEED_ADMIN_PHONE`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` to `.env.example`.
- [x] Add `"seed": "ts-node -r tsconfig-paths/register src/seeder/seeder.ts"` to `package.json`.
- [x] Run `npm run seed` on a clean database and verify:
  - All 13 capabilities are created.
  - The `super-admin` role is created with `capabilities: ['super']`.
  - The super admin user is created and can log in.
- [x] Run `npm run seed` a second time and verify no duplicates are created (idempotency check).

---

## 10. Key Architectural Decisions

| Decision | Rationale |
|---|---|
| Capabilities and Roles do NOT extend `BaseSchema`. | They are system configuration, not operational data. Soft-delete, `createdBy`, `modifiedBy`, and `status` are irrelevant. Extending `BaseSchema` would add unnecessary fields and complexity. |
| Role stores capabilities as `String[]` (slugs), not `ObjectId[]`. | Avoids a join on every login. The JWT stays self-contained. The trade-off is that deleting a capability requires a cleanup pass across the roles collection — handled explicitly by `removeCapabilityFromAllRoles()`. |
| JWT carries the full role object. | The `/me` endpoint and the guard both need role data. Embedding it in the JWT means zero DB reads for authorization — the guard is fully stateless. |
| `super` is a regular capability slug. | No special fields or flags needed. The guard adds one simple `includes('super')` check. Consistent with the existing capability-based model. |
| Users extend `BaseSchema`. | Users are operational entities. They need soft-delete for safe removal, audit fields for compliance, and status for lifecycle management. |
| Email uses a sparse unique index. | Allows multiple users with `null` email (optional field) while enforcing uniqueness when a value is provided. A regular unique index would reject multiple `null` values. |
| Seeder is a separate NestJS application context. | Reuses all injected services, config, and DB connections without duplicating anything. Exits cleanly after seeding. No risk of accidentally running on every app startup. |
| Role deletion is blocked if assigned to any user. | Prevents orphaned users with a missing role. The admin must reassign affected users before deleting the role. This is safer than nullifying the role field silently. |
| `CapabilitiesGuard` super check is a one-line addition. | Keeps the guard simple and auditable. One `includes('super')` before the existing loop — no restructuring required. |

---

*End of Document — Phase 2 Implementation Plan v1.0.0*
