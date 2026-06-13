# Getting Started

Step-by-step guide to start a new project from this template.

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm or yarn
- MongoDB (local or cloud — MongoDB Atlas)
- Redis (local or cloud — Redis Cloud, ElastiCache)

## 1. Clone the Template

```bash
git clone <template-repo-url> my-project
cd my-project
rm -rf .git
git init
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your values. At minimum for local development:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/my_project_dev
JWT_SECRET=your-dev-secret-at-least-32-characters-long!!
JWT_REFRESH_SECRET=your-dev-refresh-secret-at-least-32-chars!!
```

Generate secure secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 4. Run the Application

```bash
# Development (with hot reload)
npm run start:dev

# Debug mode
npm run start:debug

# Production
npm run build
npm run start:prod
```

## 5. Verify It Works

Once running, verify these endpoints:

```bash
# Liveness — should return { alive: true }
curl http://localhost:3000/live

# Readiness — should return { ready: true, message: '...' }
curl http://localhost:3000/ready

# Full health check — shows MongoDB, Redis, and memory status
curl http://localhost:3000/health

# Swagger docs (development only)
open http://localhost:3000/api/v1/docs

# Localization check (Arabic response messages)
curl -H "x-language: ar" http://localhost:3000/api/v1/ready
```

## 6. Create Your First Module

1. Create the module directory:
```bash
mkdir -p src/modules/products/{dto,interfaces,schemas}
```

2. Follow the structure of an existing module in `src/modules` (for example `users`, `roles`, or `capabilities`) as a starting point.

3. Register the module in `app.module.ts`:
```typescript
import { ProductsModule } from './modules/products/products.module';

@Module({
  imports: [
    // ... template infrastructure ...

    // Project modules
    ProductsModule,  // ← Add here
  ],
})
export class AppModule {}
```

4. Run and test:
```bash
npm run start:dev
# Visit http://localhost:3000/api/v1/docs to see your new endpoints
```

## 7. Customize for Your Project

### Update Swagger metadata
In `src/main.ts`, update the Swagger title and description:
```typescript
const swaggerConfig = new DocumentBuilder()
  .setTitle('My Project API')
  .setDescription('API documentation for My Project')
  // ...
```

### Extend the User schema
Add project-specific fields in `src/modules/auth/schemas/user.schema.ts` (email, role, profile image, etc.).

### Add project-specific config
Add new sections in `src/config/configuration.ts` and validation in `src/config/validation.schema.ts`.

### Update .env.example
Keep `.env.example` in sync as you add new environment variables.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run start:dev` | Start with hot reload (development) |
| `npm run start:debug` | Start with debugger attached |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run start:prod` | Run compiled output (production) |
| `npm run lint` | Run ESLint with auto-fix |
| `npm run lint:check` | Run ESLint without fixing (CI) |
| `npm run format` | Format code with Prettier |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:cov` | Run tests with coverage report |
| `npm run test:e2e` | Run end-to-end tests |

## Project Structure Overview

```
src/
├── main.ts              # Application bootstrap
├── app.module.ts        # Root module — add your modules here
├── app.controller.ts    # Health checks
├── config/              # Environment configuration
├── database/            # MongoDB + Redis connection modules
├── common/              # Shared utilities (DTOs, filters, interceptors, etc.)
└── modules/
    ├── auth/            # Authentication (login, JWT, guards)
    ├── audit-log/       # Audit trail
    └── your-module/     # Your business modules go here
```

For detailed information:
- **What's in the template:** See `docs/SETUP.md`
- **How to structure modules:** Inspect the existing modules in `src/modules`
- **How to use each component:** See `docs/USAGE_GUIDE.md`
