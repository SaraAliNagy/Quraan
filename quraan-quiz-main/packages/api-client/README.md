# API Client

Typed API client with axios and optional React Query hooks.

## Usage
Services:
- `authService.login`, `authService.refresh`, `authService.logout`

Hooks (React Query):
- `useUsers`, `useRoles`, `useCapabilities`

## Auth Integration
Use `configureAuthHandlers` from `lib/axios` to inject:
- access/refresh token readers
- token update/failure callbacks
- optional `getLanguage` to send `X-Language` (`en`/`ar`) on API requests

The web app already wires this up.
