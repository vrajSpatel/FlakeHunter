import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  { ignores: ['**/dist/', '.measure/'] },
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^[A-Z]' }] },
  },
  { files: ['dashboard/**'], languageOptions: { globals: globals.browser }, plugins: { 'react-hooks': hooks } },
  { files: ['demo/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.jest } },
];
