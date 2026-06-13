# Web App (Next.js)

This app is the front-end template. It ships with:
- App Router with locale-based routing (`/en`, `/ar`) and RTL support.
- Theme switching via `next-themes`.
- React Query setup.
- Auth middleware with refresh handling.
- Sample dashboard + IAM workspace.

## Environment
Create `apps/web/.env.local` from `apps/web/.env.example`:
- `NEXT_PUBLIC_API_URL`

## Customization
- Branding and colors: `packages/ui/src/styles/globals.css`
- Translations: `packages/i18n/src/dictionaries/*`
- Layout and pages: `apps/web/app/[lang]`
- Auth flow: `apps/web/lib/auth`

## Sample Feature
The dashboard includes an IAM workspace demonstrating:
- React Query hooks from `@workspace/api-client`
- Protected routes and capability-gated UI
