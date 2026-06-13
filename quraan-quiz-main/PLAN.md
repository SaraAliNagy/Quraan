# Monorepo Template Conversion Plan

## Goal
Create a clean, generalized, ready-to-clone monorepo template with two apps (web + api) and reusable packages. The template must keep the current stack and baseline capabilities (i18n, theming, React Query, auth middleware, Mongo + Redis, JWT scaffolding, Swagger, logging, validation), while removing all project-specific code, data, and styling.

## Scope Summary
- Keep stack: pnpm + turbo + Next.js 15 (app router) + NestJS 11 + Tailwind v4 + shadcn/ui.
- Keep baseline web features: AR/EN i18n with RTL, theme switching, React Query, auth middleware, and clean layout.
- Keep baseline backend features: Mongo + Redis init, JWT scaffolding, validation, security, Swagger, logging, health endpoints, and generic response patterns.
- Keep packages: ui, api-client, types, i18n, eslint-config, jest-config, typescript-config.
- Include minimal sample feature end-to-end for structure and onboarding.
- Generalize infra and docs; remove any sensitive data and project-specific details.

## Guiding Principles
- Template-first: everything should be reusable without renaming domain terms.
- Minimal but complete: keep only common infrastructure and example features.
- Documented: every app/package has a README or in-code comments explaining customization points.
- Easy theming: all colors and tokens must be centralized and easy to swap.

---

## Phase 1 — Inventory and Baseline Cleanup
**Objective:** Identify all project-specific assets and remove build artifacts and secrets.

- [x] Remove build artifacts: `node_modules`, `dist`, `.next`, `.turbo`, any generated files.
- [x] Remove real environment values from `apps/web/.env.local` and move to `.env.example`.
- [x] Identify and list all project-specific modules, pages, components, hooks, services, and types for removal.
- [x] Identify and list all project-specific docs and infra configuration (Docker, CI, deploy).
- [x] Decide the single Next.js config file (`next.config.mjs` or `next.config.js`) and remove the duplicate.
- [x] Run a domain audit: search for old project names, URLs, API hostnames, brand colors, and module names across the repo.

**Deliverables:**
- A clean tree without build artifacts or secrets.
- A removal list to be executed in Phase 2.

---

## Phase 2 — Repository Renaming and Global Config
**Objective:** Make the root configuration generic and consistent.

- [x] Update root `package.json` name, description, and scripts to template language.
- [x] Simplify `turbo.json` `globalEnv` to only variables actually used in the template.
- [x] Update root `README.md` to describe the template, prerequisites, and quick start.
- [x] Add a **Template Variables** section in the root README that lists the exact items a new project must rename (project name, URLs, colors, tokens, env keys).
- [x] Ensure `pnpm-workspace.yaml` and root `tsconfig.json` are accurate and minimal.
- [x] Keep `@workspace/*` scope as the default and document how to rename it if desired.

**Deliverables:**
- Generic root config and README.

---

## Phase 3 — Web App Template (apps/web)
**Objective:** Reset UI and logic while keeping the baseline features.

- [x] Keep AR/EN routing with the current i18n middleware but remove domain-specific logic in middleware.
- [x] Keep theme switching and React Query providers.
- [x] Remove domain-specific components, hooks, and pages (dashboard, orders, providers, etc.).
- [x] Create a minimal page set:
  - Home page with simple hero + navigation.
  - Login page (placeholder form and auth flow explanation only).
  - Dashboard page (protected route with placeholder content).
- [x] Keep `app/[lang]/layout.tsx` but simplify metadata and layout to generic branding.
- [x] Replace all copy with generic template copy and minimal sample content.
- [x] Keep only necessary shared utilities (language utils, server translations) and remove domain-specific libs.
- [x] Update `apps/web/components.json` to point to the generic ui package and ensure aliases are correct.
- [x] Add a `apps/web/README.md` with:
  - How to customize i18n, theme, layout, and auth.
  - How to add pages and modules.

**Deliverables:**
- A minimal but functional web template with i18n, theme, auth middleware, and React Query.

---

## Phase 4 — API App Template (apps/api)
**Objective:** Strip domain logic and keep reusable backend infrastructure.

- [x] Remove all domain modules (delivery, providers, orders, etc.).
- [x] Keep and generalize core infrastructure:
  - Config module with validation schema.
  - Mongo connection with a generic `DatabaseModule`.
  - Redis module with generic connection and health checks.
  - Global exception filter, logging interceptor, response transform interceptor.
  - CORS and Helmet configuration.
  - Swagger setup.
- [x] Keep health endpoints and make them generic.
- [x] Add minimal sample modules:
  - `auth` module with JWT scaffolding (login/refresh endpoints returning sample tokens).
  - `users` or `items` module with simple CRUD (Mongoose schema + service + controller).
- [x] Replace config names with generic defaults (no domain names).
- [x] Add `apps/api/README.md` explaining configuration, modules, and extension points.

**Deliverables:**
- A clean NestJS template with baseline infra and a minimal example module.

---

## Phase 5 — Shared Packages
**Objective:** Generalize all packages and align them with the template.

- [x] `@workspace/ui`
  - Remove brand-specific tokens.
  - Keep a minimal, neutral light/dark palette in `globals.css`.
  - Add clear comments and a short customization guide for color swapping.
  - Keep shadcn components but remove project-specific components and styles.

- [x] `@workspace/api-client`
  - Keep `axios` base and token refresh handling.
  - Replace project services with a minimal `authService` and `itemsService` aligned to the sample API.
  - Document how to add services and hooks.

- [x] `@workspace/types`
  - Replace domain types with generic types: `User`, `Item`, `Pagination`, `BaseResponse`.
  - Keep only what is necessary for the sample modules.

- [x] `@workspace/i18n`
  - Replace large dictionaries with a minimal template dictionary.
  - Keep the structure and tooling intact.
  - Document how to add new locales and keys.

- [x] Config packages (`eslint-config`, `jest-config`, `typescript-config`)
  - Keep as-is unless they reference removed packages.
  - Add README notes about usage in apps and packages.

**Deliverables:**
- All packages are generalized, minimal, and documented.

---

## Phase 6 — Infrastructure and Tooling
**Objective:** Generalize Docker, CI, and local tooling.

- [x] Update Docker files and `docker-compose*.yml` to use generic names and envs.
- [x] Ensure Mongo + Redis services are named generically and documented.
- [x] Generalize or simplify `.github/workflows` (e.g., lint + build + test only).
- [x] Remove any deployment secrets or project-specific CI steps.
- [x] Add a `docs/INFRA.md` describing Docker usage and environment setup.
- [x] Set the repo as internal-facing: include a clear internal-use notice in README and remove any public release metadata.

**Deliverables:**
- Generic infra templates with documentation.

---

## Phase 7 — Documentation and Onboarding
**Objective:** Make the repo self-explanatory for cloning and customization.

- [x] Root README with:
  - Quick start instructions.
  - Environment setup.
  - Project structure map.
  - How to customize branding, i18n, and modules.
  - Renaming checklist for new projects (apps, packages, docker services, envs, docs).
- [x] Per-app READMEs (web/api) and per-package READMEs (ui, api-client, types, i18n).
- [x] A `docs/GETTING_STARTED.md` that walks through first-time setup and adding a new module.

**Deliverables:**
- Clear onboarding and extension docs.

---

## Phase 8 — Verification Checklist
**Objective:** Ensure the template is clean, runnable, and ready to clone.

- [x] `pnpm install` works without errors.
- [x] `pnpm dev` starts both apps through turbo.
- [x] Web app renders Home and Dashboard with i18n and theme switching.
- [ ] API app health endpoint responds and Swagger UI loads. (pending env setup)
- [ ] Example API endpoints are reachable and match `api-client` services. (pending env setup)
- [x] No domain-specific wording or assets remain.
- [x] No references to old project names, URLs, or branding remain after search/audit.
- [x] No real secrets or environment values remain in the repo.

**Deliverables:**
- Verified, clean template ready for use.

---

## Suggested Sample Feature (Minimal)
- API: `items` CRUD with Mongoose schema, DTOs, service, controller.
- Web: list + create item page using React Query and `api-client`.
- Shared types: `Item`, `BaseResponse`, pagination helpers.
- i18n: small dictionary for the sample page labels.

---

## Cleanup Targets (Non-Exhaustive)
- Remove all domain-specific modules in `apps/api/src/modules/*`.
- Remove domain-specific components, hooks, and lib code in `apps/web/components`, `apps/web/hooks`, `apps/web/lib`.
- Remove domain-specific docs in `docs/` and replace with generic documentation.
- Remove project branding from `packages/ui/src/styles/globals.css` and any hard-coded colors.
- Remove project-specific environment keys unless they are part of the template baseline.

---

## Renaming Checklist (For New Projects)
- [ ] Update root `package.json` `name` and `description`.
- [ ] Rename apps (`apps/web`, `apps/api`) if desired and update their `package.json` names.
- [ ] Update import aliases and path mappings if renaming apps/packages.
- [ ] Update Docker service names, database names, and container names.
- [ ] Update all env variables: API base URLs, public keys, DB names, JWT secrets, etc.
- [ ] Replace theme tokens and brand colors in `packages/ui/src/styles/globals.css`.
- [ ] Update README titles and any internal documentation references.

---

## Acceptance Criteria
- Template starts cleanly with no production data, secrets, or domain references.
- Web app provides a documented base with i18n, theme, auth middleware, and a simple sample page.
- API app provides a documented base with Mongo + Redis, JWT scaffolding, Swagger, and a sample module.
- Shared packages are generic, minimal, and documented.
- Repo can be cloned and used as the starting point for a new product with minimal changes.

