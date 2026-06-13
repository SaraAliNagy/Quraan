# Workspace Monorepo Template

Internal use only. Do not publish this repository.

## Overview
- Two apps: `apps/web` (Next.js 15) and `apps/api` (NestJS 11).
- Shared packages in `packages/*` (ui, api-client, types, i18n, configs).
- Turbo + pnpm for task orchestration and workspaces.

## Quick Start
1. `pnpm install`
2. `pnpm dev`

## Project Structure
- `apps/web` Next.js app with i18n (AR/EN + RTL), theme switching, React Query, auth middleware.
- `apps/api` NestJS API with Mongo + Redis, JWT scaffolding, Swagger, logging, validation.
- `packages/ui` shared UI components and theme tokens.
- `packages/api-client` typed API client and hooks.
- `packages/types` shared types for API + web.
- `packages/i18n` shared dictionaries and translation utilities.
- `packages/eslint-config`, `packages/jest-config`, `packages/typescript-config` shared tooling.

## Template Variables
- Project name and description in `package.json` and app READMEs.
- API base URL and env values in `.env.example` files.
- Branding tokens in `packages/ui/src/styles/globals.css`.
- i18n dictionary content in `packages/i18n/src/dictionaries/*`.
- Sample feature modules in `apps/api` and `apps/web`.

## Renaming Checklist
- Update root `package.json` `name` and `description`.
- Rename apps (`apps/web`, `apps/api`) if desired and update their `package.json` names.
- Update import aliases and path mappings if renaming apps/packages.
- Update Docker service names, database names, and container names.
- Update all env variables: API base URLs, public keys, DB names, JWT secrets, etc.
- Replace theme tokens and brand colors in `packages/ui/src/styles/globals.css`.
- Update README titles and any internal documentation references.

## Scripts
- `pnpm dev` runs all apps in dev mode with turbo.
- `pnpm build` builds all apps and packages.
- `pnpm lint` runs lint across the workspace.
- `pnpm format` formats TypeScript and Markdown.

## Workspace Scope
This template uses the `@workspace/*` package scope. Keep it as-is or update it across apps and packages when creating a new project.
