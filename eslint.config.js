import js from '@eslint/js';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tsParser from '@typescript-eslint/parser';

export default [
  { ignores: ['dist/**', '**/node_modules/**', 'pocketbase/pb_data/**', 'pocketbase/pb_migrations/**', 'test-results/**', 'playwright-report/**', 'ops/**', 'apps/**/dist/**', 'server/cms/dist/**', 'apps/**/.nuxt/**'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  { files: ['**/*.{js,mjs,cjs,vue}'], languageOptions: { globals: globals.node }, rules: {
    'vue/multi-word-component-names': ['error', { ignores: ['Lavamilk'] }],
    'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none', varsIgnorePattern: '^_' }],
  } },
  { files: ['src/**/*.{js,vue}', 'apps/ai-agent/src/**/*.{js,vue}', 'tests/e2e/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['apps/cms-admin/src/**/*.ts'], languageOptions: { parser: tsParser, globals: globals.browser }, rules: {
    'no-undef': 'off', 'no-unused-vars': 'off',
  } },
  { files: ['shared/site-config/**/*.ts'], languageOptions: { parser: tsParser }, rules: {
    'no-undef': 'off', 'no-unused-vars': 'off',
  } },
  { files: ['apps/cms-admin/src/**/*.vue'], languageOptions: { globals: globals.browser, parserOptions: { parser: tsParser } }, rules: {
    'no-undef': 'off', 'no-unused-vars': 'off',
  } },
  { files: ['pocketbase/pb_hooks/*.pb.js'], languageOptions: { globals: {
    routerAdd: 'readonly', __hooks: 'readonly', $os: 'readonly', $http: 'readonly', $apis: 'readonly', Record: 'readonly',
  } } },
];
