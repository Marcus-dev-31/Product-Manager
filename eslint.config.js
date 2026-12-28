import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // backend tiene su propio tsconfig y no usa React; vendor es SheetJS.
  globalIgnores(['dist', 'dev-dist', 'backend', 'vendor']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Un nombre que empieza con _ es "lo saco a propósito y no lo uso"
      // (por ejemplo, tempId al armar el payload para el servidor).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
      ],
      // Solo afecta la recarga en caliente de `npm run dev`. Es normal en
      // AuthContext (exporta el Provider y useAuth) y en main.tsx.
      'react-refresh/only-export-components': 'warn',
    },
  },
])