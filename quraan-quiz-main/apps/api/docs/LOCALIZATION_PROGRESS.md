# Localization Implementation Progress

Date: 2026-02-27
Scope: API response-message localization using `x-language` (`en`/`ar`)

## Goal

Enable localized success and error response messages across the template while keeping machine-readable contracts (`errorCode`) stable.

## Implementation Status

- [x] Added request language model (`en`/`ar`) and constants
- [x] Added locale dictionaries (`en`, `ar`) with shared message keys
- [x] Added `LocalizationService` with:
  - key lookup
  - fallback to English
  - simple parameter interpolation (`{name}`)
- [x] Extended request context to include `language`
- [x] Updated middleware to:
  - resolve `x-language`
  - store language in request context
  - set `Content-Language` response header
- [x] Updated CORS allowed headers to include `X-Language`
- [x] Updated success response DTO factories to resolve localized messages from keys
- [x] Updated global exception filter to localize error messages and support:
  - `message` as a key
  - optional `messageKey`
  - optional `messageParams`
  - optional explicit `errorCode`
- [x] Migrated current controllers/services/guards to message keys
- [x] Added Swagger header docs (`x-language`) on API controllers
- [x] Updated template documentation

## Key Design Decisions

1. Key-based messages instead of hardcoded text.
2. Request-scoped language resolution in middleware, not controller-level parsing.
3. Centralized translation in response builders/filter to avoid repeated module logic.
4. Keep `errorCode` language-agnostic for frontend branching.
5. Fallback strategy: invalid or missing language defaults to English.

## Files Added

- `src/common/i18n/types.ts`
- `src/common/i18n/locales/en.ts`
- `src/common/i18n/locales/ar.ts`
- `src/common/i18n/localization.service.ts`
- `src/common/i18n/index.ts`
- `docs/LOCALIZATION_PROGRESS.md`

## Files Updated (Core)

- `src/common/context/request-context.service.ts`
- `src/common/context/request-context.middleware.ts`
- `src/common/dtos/base-response.dto.ts`
- `src/common/filters/http-exception.filter.ts`
- `src/common/index.ts`
- `src/main.ts`
- `src/app.controller.ts`
- `src/modules/auth/auth.controller.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/guards/auth.guard.ts`
- `src/modules/auth/guards/capabilities.guard.ts`

## Notes

- Validation field-level messages are still whatever class-validator emits unless they are defined as translation keys.
- Build verification is currently affected by existing TypeScript errors outside the localization scope; localization files themselves were integrated and type-checked as part of the changed modules.
