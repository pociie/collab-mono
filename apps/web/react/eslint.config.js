import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  // ── 무시 ───────────────────────────────────────────────────────────────────
  {
    ignores: ['dist/**', 'node_modules/**', '.turbo/**', 'eslint.config.js'],
  },

  // ── 기반: TypeScript 추천 규칙 + Prettier 충돌 제거 ────────────────────────
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,

  // ── TypeScript / React 공통 ─────────────────────────────────────────────────
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2022,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  // ── React Hooks + Vite HMR ───────────────────────────────────────────────
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // withSlotBoundary HOC, slot export 상수 허용
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },

  // ── 아키텍처 경계: app/ ─────────────────────────────────────────────────────
  // app/은 Shell 전용. features/의 adapters를 직접 import 금지.
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/features/*/adapters/**'],
              message:
                'app/ must not import feature adapters directly. Use the engine.ts or index public entry.',
            },
          ],
        },
      ],
    },
  },

  // ── 아키텍처 경계: components/ui/ ─────────────────────────────────────────
  // 디자인 시스템 기본 단위는 도메인에 의존하지 않는다.
  {
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@collab/*'],
              message: 'components/ui/ must not depend on domain packages.',
            },
            {
              group: ['**/features/**', '**/pages/**'],
              message: 'components/ui/ must not import domain or page-specific code.',
            },
          ],
        },
      ],
    },
  },

  // ── 아키텍처 경계: pages/ 교차 import ────────────────────────────────────
  // 다른 페이지의 components를 @pages alias로 직접 참조 금지.
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@pages/*/components/**'],
              message:
                'Cross-page component imports are forbidden. Move shared components to src/components/.',
            },
          ],
        },
      ],
    },
  },
);
