import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  // ── 전역 무시 ──────────────────────────────────────────────────────────────
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
      // React app 은 apps/web/react/eslint.config.js 에서 별도 관리
      'apps/web/**',
      // 설정 파일 자체는 lint 대상에서 제외
      '*.config.js',
      '*.config.ts',
      'scripts/**',
    ],
  },

  // ── TypeScript 공통 기반 ────────────────────────────────────────────────────
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,

  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.es2022,
        ...globals.node,
      },
    },
    rules: {
      // 미사용 변수: _접두어로 의도적 무시 표현 허용
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      // type import 일관성
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      // any는 NestJS DI 패턴에서 불가피한 경우가 있으므로 warn
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  // ── NestJS 서비스: decorator 메타데이터 패턴 허용 ──────────────────────────
  {
    files: ['apps/services/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
);
