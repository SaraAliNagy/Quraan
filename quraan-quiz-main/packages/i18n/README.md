# i18n Package

Locale dictionaries and helpers shared across apps.

## Add a Locale
- Add a new JSON file in `packages/i18n/src/dictionaries/`.
- Export it in `packages/i18n/src/dictionaries/index.ts`.
- Update `SupportedLocale` usage in the web app if needed.

## Add Keys
- Add new keys in `en.json` first.
- Mirror the same structure in other locale files.