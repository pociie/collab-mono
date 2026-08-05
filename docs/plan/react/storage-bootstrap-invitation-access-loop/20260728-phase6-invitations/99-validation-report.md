# Phase 6 Validation Report

## Passed

```text
npm --prefix apps/components/core-domain/team-collaboration run test
  10 files / 87 tests passed

npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
  passed

Admin source test enumeration (excluding generated dist test duplicates)
  17 files / 80 tests passed

npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/admin run build
  passed

npx tsc -p apps/web/react/tsconfig.app.json --noEmit
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run build
  passed; lint retained four existing warnings and build retained the existing
  >500 kB client-chunk advisory

npm --prefix e2e run typecheck
npm --prefix e2e run test:p0
  20 tests passed / 20 pre-existing opt-in tests skipped

Targeted Prettier and git diff --check
  passed
```

## Browser Contract Evidence

The current branch React dev server was tested with Playwright at the HTTP
boundary (no external storage mutation):

- `{ state: 'ready', accessMode: 'invitation' }` renders **초대 코드로 팀에
  참여하세요**, one visual-sensitive input, and **팀 참여** after **시작하기**.
- `{ state: 'ready', accessMode: 'dev-picker' }` renders the existing
  **사용자로 로그인** picker and **워크스페이스 열기** action.
- A mocked accepted redemption sent exactly `{"code":"tiv1_test-secret-value"}`
  once, read `/auth/session` twice (initial anonymous then fresh authenticated),
  and the submitted value was absent from document text after transition.
- At a 375 px viewport, `document.documentElement.scrollWidth <= window.innerWidth`.

The current-branch Admin was separately started against an ephemeral control
DB on port 3303. It returned `GET /bootstrap/status` as `200`, `no-store`, and
`{"state":"uninitialized"}`, and `GET /auth/session` as `200`, `private,
no-store`, and `{"authenticated":false}`. The temporary server, DB, and local
screenshots were removed after review.

## Known Baseline Limitation

`npm --prefix apps/web/react run typecheck` can fail with existing `TS6310`
composite-reference diagnostics when preceding package checks invoke
`--noEmit`. The standalone app TypeScript check and the production build above
both pass and cover this source. The residual belongs to the repository's
project-reference configuration, not this Phase 6 change.
