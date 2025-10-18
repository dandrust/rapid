// .eslintrc.cjs
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: './tsconfig.json',
  },
  plugins: ['@typescript-eslint', 'prettier'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended', // adds prettier + turns off conflicting rules
  ],
  env: {
    es2022: true,
  },
  ignorePatterns: ['dist/', 'node_modules/'],

  overrides: [
    // ✅ Core, platform-agnostic logic
    {
      files: ['src/lib/**/*.{ts,tsx}'],
      env: { browser: false, node: false },
      rules: {
        'no-restricted-globals': [
          'error',
          'window',
          'document',
          'navigator',
          'location',
        ],
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: [
                  'fs',
                  'path',
                  'os',
                  'child_process',
                  'url',
                  'http',
                  'https',
                  'stream',
                ],
                message:
                  'Node built-ins are not allowed in src/lib; keep it platform-agnostic.',
              },
            ],
          },
        ],
      },
    },

    // ✅ Node adapter
    {
      files: ['src/adapters/node/**/*.{ts,tsx}'],
      env: { node: true },
    },

    // ✅ Web adapter
    {
      files: ['src/adapters/web/**/*.{ts,tsx}'],
      env: { browser: true },
    },

    // ✅ Tests
    {
      files: ['tests/**/*.{ts,tsx}'],
      env: { node: true, jest: true },
    },
  ],
};
