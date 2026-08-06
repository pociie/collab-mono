# Phase 9 Browser and E2E Evidence

## Decision

**ACCEPT_WITH_RESIDUAL**

The current React implementation was exercised in the Orca embedded browser
against a local-only, non-provider mock. Welcome, unlock, invitation,
storage-recovery, and authenticated owner member-administration surfaces use the
expected semantic selectors and bounded recovery copy. The selected viewport,
theme, font, scale, 200% CSS zoom, reduced-motion, and sensitive-value checks
passed without horizontal overflow or captured secret screenshots.

This is a semantic/runtime browser review, not a pixel-parity claim. No target
design screenshot was supplied, browser-native zoom was not automated, and no
live Notion or Obsidian system was contacted.

## Browser Boundary

- Browser: Orca embedded browser, page
  `e36eea62-0aa4-4ea3-9976-01a120a78119`.
- React origin: `http://127.0.0.1:5189`.
- Backend: temporary local HTTP fixture on `127.0.0.1:3399`.
- The fixture contained only synthetic Team/project/member data and bounded
  failure responses. It did not initialize an SDK, read repository secrets, or
  call an external provider.
- No screenshot containing an unlock secret, invitation code, provider token,
  member identifier, or storage path was captured or persisted.

## Public Start and Invitation Flow

At `390x844`, the welcome screen rendered a named region and level-one heading,
the `시작하기` action measured `44px`, and
`document.documentElement.scrollWidth === innerWidth`.

The invitation fixture then proved:

- `data-component="invitation-code-entry"` moves through `idle`, `pending`, and
  `retryable-error`.
- The heading receives focus on entry.
- The invitation field has an accessible label and
  `data-visual-sensitive="true"`.
- During a deliberately delayed local response, the root state was `pending`,
  the submit action was disabled, and its accessible text was
  `참여 상태를 확인하는 중...`.
- With `prefers-reduced-motion: reduce`, the pending state had zero elements
  with a non-zero CSS animation.
- After the bounded rejection, the sensitive input length was `0`, the submitted
  canary was absent from `document.body.textContent`, the root state was
  `retryable-error`, and focus moved to the generic alert.
- The released alert contained only the user-facing retry guidance; it did not
  contain the submitted code, provider detail, URL, token, or path.

## Unlock and Storage Recovery

The unlock screen at `390x844` focused the level-one heading, exposed one empty
`data-visual-sensitive` field, retained no horizontal overflow, and used a
`44px` primary action.

The `storage-error` fixture at `834x1112` rendered:

- `data-state="terminal-error"`;
- a focused level-one heading;
- only bounded storage recovery copy;
- a `시작 화면으로 돌아가기` action measuring `44px`;
- no horizontal overflow.

No provider URL, database/resource identifier, vault path, token, or raw error
message appeared in the released status surface.

## Authenticated Owner Member Administration

An authenticated owner fixture projected only
`team:members:manage` for `team-1`. The application opened the existing preset
settings modal and showed `팀 관리` based on that server-projected capability.
The runtime result was:

- `team-administration[data-state="success"]`;
- `member-administration[data-state="success"]`;
- two member rows from the bounded administration DTO;
- the immutable owner row exposed no role-change or remove action;
- the mutable member row exposed `역할 변경` and `멤버 제거`, each `44px` high;
- entering role edit rendered labelled `역할` and disabled `직함` controls;
- the role control contained only the current `멤버` role and the server-allowed
  `옵저버` transition;
- the member surface had no horizontal overflow.

The member identity regions carry `data-visual-sensitive="true"`; consequently
no screenshot of this state was saved. The browser snapshot was used only for
semantic/accessibility inspection.

## Theme, Font, Scale, and Viewport Matrix

The welcome surface rendered without horizontal overflow in these current
Display System combinations:

- light / midnight / Pretendard / compact;
- light / ivory / SUIT / comfortable;
- light / sage / Noto Sans KR / default;
- light / rose / System / compact;
- dark / midnight / Pretendard / comfortable;
- dark / aurora / SUIT / default;
- dark / ember / Noto Sans KR / compact;
- dark / cobalt / System / comfortable.

The breakpoint boundary sweep covered widths `520`, `760`, `761`, `900`,
`901`, `1099`, `1280`, `1281`, and `1440` at height `900`. Every sample had
`scrollWidth === innerWidth` and a `44px` welcome action.

A CSS `zoom: 2` check at layout width `1440` retained no horizontal overflow
and produced an `88px` visual action height. This is evidence for application
reflow under CSS scaling only; it is not represented as browser-native 200%
zoom certification.

## Coordinator-Owned E2E

`e2e/tests/hardening/storage-outage-recovery.test.ts` proves a single authority
object cannot use a retained storage snapshot during a provider outage and is
re-evaluated against the replacement Team/project projection after recovery.
The canary provider URL/token/path is absent from the released status.

The initial independent Lane B review correctly rejected this artifact because
the E2E TypeScript program did not enable the decorator syntax already required
by the imported Board implementation and the file was not Prettier-clean. The
coordinator added the matching decorator compiler options to `e2e/tsconfig.json`
and formatted the test. The following reruns passed:

```text
npm --prefix e2e run typecheck
# exit 0

cd e2e
env -u COLLAB_E2E_LIVE -u COLLAB_E2E_LIVE_RAG \
  -u COLLAB_E2E_LIVE_CHAT -u COLLAB_RAG_LIVE \
  -u COLLAB_CHAT_LIVE -u COLLAB_NOTION_LIVE -u NOTION_LIVE_E2E \
  npx vitest run -c vitest.config.ts \
  tests/hardening/storage-outage-recovery.test.ts
# 1 file, 1 test passed

npx prettier --check e2e/tsconfig.json \
  e2e/tests/hardening/storage-outage-recovery.test.ts
# all matched files use Prettier code style
```

An earlier invocation from the repository root used an E2E-relative test path
with the E2E config and therefore selected no files. It is not counted as a
behavior failure; the correct package-working-directory invocation above is the
recorded gate.

## Post-Correction Browser Regression

The corrected owner member editor was reopened in the running application.
Entry focus moved to `role-field`; the editor subtree owned `role-field`,
`title-field`, `cancel-action`, `save-action`, and the persistent polite
`status` slot, while `error-summary` remained correctly conditional. Cancel
closed the editor and restored focus to `edit-role-action`. Both editor actions
measured `44px` high and the member surface retained no horizontal overflow.

The storage settings panel was then exercised with the local Team fixture and
the fail-closed Workspace status endpoint. The Obsidian credential form
rendered as `idle` inside `storage-panel[data-state="success"]`. Runtime
measurements confirmed:

- the API-key reveal action was exactly `44px` by `44px`, with matching minimum
  dimensions;
- `prefers-reduced-motion: reduce` was active, the credential form had
  `animation-name: none` and `transition-duration: 0s`;
- the storage subtree contained no `stm-*`, `cs-spinner`, or `--fs-*` class or
  inline-style reference; and
- the storage panel had no horizontal overflow.

The configured endpoint value and credential field were inspected only through
semantic/runtime queries. No sensitive screenshot was captured or persisted.

## Residuals

- Pixel parity is unavailable because no target screenshot or Figma frame was
  selected for this slice.
- Browser-native 200% zoom and the complete Cartesian product of every theme,
  font, density, breakpoint, and state remain unavailable evidence; the matrix
  above is the representative accepted sample.
- No live Notion/Obsidian mutation or outage/recovery scenario ran.
- Dapr- and Provenance-dependent paths remain separately fail-closed and were
  not promoted by this browser review.
