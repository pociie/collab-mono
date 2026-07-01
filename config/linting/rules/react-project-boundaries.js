export const reactProjectBoundaries = [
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
];
