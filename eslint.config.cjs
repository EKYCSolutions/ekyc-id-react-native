const { defineConfig } = require('eslint/config');
const universe = require('eslint-config-universe/flat/native');
const universeWeb = require('eslint-config-universe/flat/web');

module.exports = defineConfig([
  { ignores: ['build'] },
  ...universe,
  ...universeWeb,
  {
    rules: {
      // Enums are a const object plus a type with the same name (FrameStatus.X / FrameStatus).
      '@typescript-eslint/no-redeclare': 'off',
      // `void promise` marks intentionally unawaited native calls.
      'no-void': 'off',
    },
  },
]);
