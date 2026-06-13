# Usage Guide

Practical guide for using every component in this template.

## Authentication

### Protecting Routes

Every route is protected by default (AuthGuard is global). To make a route public:

```typescript
import { Public } from '@/modules/auth';

@Public()
@Get('catalog')
getCatalog() { ... }
```

### Requiring Permissions

Use `@Capabilities()` to declare required permissions. The user needs at least ONE of the listed capabilities (OR logic):

```typescript
import { Capabilities } from '@/modules/auth';

@Capabilities('order.create')
@Post()
create() { ... }

// Multiple capabilities — user needs order.read OR order.admin
@Capabilities('order.read', 'order.admin')
@Get()
findAll() { ... }
```

### Accessing the Current User

**In controllers** — from the request object:

```typescript
import { JwtPayload } from '@/modules/auth';

@Get('profile')
getProfile(@Req() req: Request) {
  const user = req['user'] as JwtPayload;
  // user.sub = userId, user.username, user.capabilities
}
```

**In services** — from RequestContextService (no @Req() injection needed):

```typescript
import { RequestContextService } from '@/common';

const userId = RequestContextService.getUserId();
```

### Extending the User Schema

Add project-specific fields by modifying the User schema in `src/modules/auth/schemas/user.schema.ts`:

```typescript
@Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Role' })
role: any;

@Prop({ type: String })
email: string;

@Prop({ type: String })
profileImageUrl: string;
```

Then override `buildAuthenticatedUser()` in the auth service to include these fields in the JWT response.

## API Responses

### Success Responses

```typescript
import { BaseResponseDto, PaginatedResponseDto } from '@/common';

// Single entity
return BaseResponseDto.success(user, 'users.create.success');
// → { success: true, message: '...', data: { ... }, timestamp: '...' }

// Paginated list
return PaginatedResponseDto.paginated(users, 100, 1, 20, 'users.read.success');
// → { success: true, data: [...], pagination: { ... }, ... }
```

### Error Responses

Errors are handled automatically by the global HttpExceptionFilter. Just throw NestJS exceptions:

```typescript
import { ErrorCode } from '@/common';

throw new NotFoundException('errors.users.notFound');
throw new UnauthorizedException({
  errorCode: ErrorCode.INVALID_CREDENTIALS,
  message: 'errors.auth.invalidCredentials',
});
throw new ForbiddenException({
  errorCode: ErrorCode.INSUFFICIENT_PERMISSIONS,
  message: 'errors.authorization.insufficientPermissions',
});
```

The filter produces a standardized response:
```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "INVALID_CREDENTIALS",
  "message": "Invalid credentials",
  "requestId": "req-1737123456-abc123",
  "timestamp": "2025-01-17T12:00:00.000Z"
}
```

## Localization

Response messages are localized using the `x-language` request header.

- Supported values: `en`, `ar`
- Default when missing/invalid: `en`
- Response header: `Content-Language` is set to the resolved language

Example:

```bash
curl -H "x-language: ar" http://localhost:3000/api/v1/ready
```

Implementation pattern:

```typescript
// Success message keys
return BaseResponseDto.success(user, 'users.create.success');

// Error message keys + optional explicit error codes
throw new UnauthorizedException({
  errorCode: ErrorCode.INVALID_CREDENTIALS,
  message: 'errors.auth.invalidCredentials',
});
```

## Audit Logging

### Explicit Logging (Primary Approach)

Call `auditLogService.log()` in your service for rich audit entries:

```typescript
import { AuditLogService } from '@/modules/audit-log';
import { AuditAction } from '@/common';

// On create — log with snapshot
await this.auditLogService.log({
  entityType: 'Order',
  entityId: order.id,
  action: AuditAction.CREATE,
  snapshot: order,
});

// On update — log with before/after diff
const before = await this.repository.findRawById(id);
const updated = await this.repository.update(id, dto, userId);
const after = await this.repository.findRawById(id);
const changes = this.auditLogService.calculateChanges(before, after);
if (changes) {
  await this.auditLogService.log({
    entityType: 'Order',
    entityId: updated.id,
    action: AuditAction.UPDATE,
    changes,
  });
}

// On delete
await this.auditLogService.log({
  entityType: 'Order',
  entityId: order.id,
  action: AuditAction.DELETE,
});
```

### Automatic Logging (Safety Net)

The AuditInterceptor automatically logs any POST/PUT/PATCH/DELETE request that wasn't already logged by the service. You don't need to do anything — it's the safety net.

To skip automatic logging for specific routes:

```typescript
import { SkipAudit } from '@/common';

@SkipAudit()
@Post('webhook')
handleWebhook() { ... }
```

### Querying Audit History

```typescript
// What happened to this entity?
const history = await this.auditLogService.getEntityHistory('Order', orderId);

// What did this user do?
const actions = await this.auditLogService.getUserActions(userId);

// What happened in this request?
const trail = await this.auditLogService.getRequestAuditTrail(requestId);
```

## Query & Pagination

### Using BaseQueryOptionsDto

Extend it for module-specific filters:

```typescript
import { BaseQueryOptionsDto } from '@/common';

export class OrderQueryDto extends BaseQueryOptionsDto {
  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsMongoId()
  customerId?: string;
}
```

Clients send queries like:
```
GET /api/v1/orders?page=2&pageSize=10&sortBy=createdAt&sortDirection=desc&search=urgent&status=pending
```

### Using FilterParam Decorator

For complex nested filters, use the `@FilterParam()` decorator:

```typescript
import { FilterParam } from '@/common';

@Get()
findAll(
  @Query() query: OrderQueryDto,
  @FilterParam() filters: Record<string, any>,
) {
  // Client sends: ?filters[status][0]=active&filters[type][0]=urgent
  // filters = { status: ['active'], type: ['urgent'] }
}
```

## Rate Limiting

Global default: 60 requests per 60 seconds. Override per-route:

```typescript
import { Throttle, SkipThrottle } from '@nestjs/throttler';

// Stricter limit for login (prevent brute force)
@Throttle({ default: { limit: 5, ttl: 60000 } })
@Post('login')
login() { ... }

// No rate limiting for this route
@SkipThrottle()
@Get('public-data')
getPublicData() { ... }
```

## Configuration

### Reading Config Values

```typescript
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SomeService {
  constructor(private readonly configService: ConfigService) {}

  someMethod() {
    const port = this.configService.get<number>('app.port');
    const dbUri = this.configService.get<string>('database.uri');
    const jwtSecret = this.configService.get<string>('jwt.secret');
  }
}
```

### Adding Project-Specific Config

Add new namespaces in `src/config/configuration.ts`:

```typescript
export default () => ({
  // ... existing config ...

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
});
```

Add validation in `src/config/validation.schema.ts`:

```typescript
STRIPE_SECRET_KEY: Joi.string().required(),
STRIPE_WEBHOOK_SECRET: Joi.string().required(),
```

## Redis

### Injecting the Redis Client

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { REDIS_CLIENT } from '@/database';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.redis.setex(key, ttlSeconds, value);
    } else {
      await this.redis.set(key, value);
    }
  }
}
```

## Request Context & Correlation IDs

Every request gets a unique correlation ID (generated by middleware or passed via `X-Correlation-ID` header). This ID appears in logs, error responses, and audit entries.

```typescript
import { RequestContextService } from '@/common';

// Get the current request's correlation ID
const requestId = RequestContextService.getRequestId();

// Get the current authenticated user's ID
const userId = RequestContextService.getUserId();

// Get the resolved request language (en/ar)
const language = RequestContextService.getLanguage();
```

## Path Aliases

Use `@/` imports instead of relative paths:

```typescript
// Instead of:
import { BaseSchema } from '../../../common/schemas/base.schema';

// Use:
import { BaseSchema } from '@/common';
import { AuthService } from '@/modules/auth';
import { REDIS_CLIENT } from '@/database';
import { configuration } from '@/config';
```
