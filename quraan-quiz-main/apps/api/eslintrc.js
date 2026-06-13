module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended', // Must be last — disables ESLint rules that conflict with Prettier
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js', 'dist/', 'node_modules/'],
  rules: {
    // ── TypeScript Rules ──────────────────────────────────────────

    // Allow explicit 'any' — sometimes necessary for Mongoose Mixed types,
    // third-party libs, and audit log metadata. Warn instead of error.
    '@typescript-eslint/no-explicit-any': 'warn',

    // Allow unused vars that start with _ (convention for intentionally unused params)
    // e.g., (_doc, ret) => { ... } in Mongoose transforms
    '@typescript-eslint/no-unused-vars': [
      'warn',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      },
    ],

    // Allow empty functions — common in interface implementations and default callbacks
    '@typescript-eslint/no-empty-function': 'off',

    // Allow non-null assertions (!) — used with DI-injected properties
    '@typescript-eslint/no-non-null-assertion': 'off',

    // Enforce return types on public methods (helps with API documentation)
    // but not on inline functions or expressions
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',

    // Allow require() imports — sometimes needed for dynamic imports
    '@typescript-eslint/no-var-requires': 'warn',

    // ── General Rules ─────────────────────────────────────────────

    // Consistent return — all code paths must return or none
    'consistent-return': 'off', // TypeScript handles this better with noImplicitReturns

    // No console.log in production code — use NestJS Logger instead
    // Warn so existing console usage is visible but doesn't block builds
    'no-console': 'warn',
  },
};
