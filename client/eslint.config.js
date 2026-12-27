import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettier, // last: turns off rules that would conflict with Prettier
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    // Temporary: TanStack Query replaces this hook's logic in task 3c.
    // Remove this block then. See the Decisions log in docs/ARCHITECTURE.md.
    files: ['src/hooks/useDiningBrowser.ts'],
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
])
