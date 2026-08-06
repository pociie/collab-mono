# Browser Matrix Post-Target Revalidation

Date: 2026-08-06

Decision: **ACCEPT**

## Required Provenance

```text
execution_mode: orca_orchestration_coordinator_recovery
executor: Codex independent browser acceptance worker; lifecycle settled by root coordinator
task_or_agent_ref: task_f36265e8633f / ctx_404272b2fa4f / term_a6484738-ca6e-45bf-94bd-197c1ecbf6da
started_at: 2026-08-05T16:11:02Z
completed_at: 2026-08-05T16:30:29.884Z
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/94-browser-matrix-post-target-revalidation.md
provenance_check: orca status reported runtime 45db2b8c-028b-438e-ab6c-1a00a238b4e5 on app 1.4.168; task, dispatch, terminal, and exclusive file ownership matched before execution; the worker attempted worker_done once, Orca rejected it with dispatch_capability_invalid, and the coordinator settled the accepted technical report without claiming a valid worker report
evidence_inspected: active plan in full; reports 92 and 93; fixture 75; manifest 76 including visualParity, scenarioCatalog, payload refs, deterministic placeholders, and selector supersession; notes 77; current App, StartupGate, InvitationCodeEntry, AppFrame, AppFrame CSS, shared kit, Display System preference runtime, and team/storage administration selector sources
accepted_findings: VP-01 through VP-18 passed independently; VP-08 empty and populated passed; VP-13 loading, empty, and selection passed; corrected VP-14 mobile menu and all visible narrow targets measured at least 44 by 44
rejected_or_non_applicable_findings: no current matrix row was rejected or classified not applicable; report 92's retained VP-14 rejection is historical input and report 93's correction is independently proven here
unresolved_or_stop_findings: none blocking; the Orca keypress wrapper acknowledged Tab but emitted no page keydown, so VP-01 also exercised the same React keyboard handoff with a page-scoped cancellable Tab event and verified focus on welcome-primary-action
validation_refs: exact viewport/theme/font/scale/motion setup before every row or variant; literal HttpOnly collab_fixture cookie before navigation; DOM selector/state/slot checks; focus and real mutation interactions; target and overflow measurements; page-scoped Orca console/network ledgers; fixture privacy-safe request lines; scenario resets; storage/cookie/page/runtime cleanup; listener/PID comparison
residual_risk: this is deterministic non-live browser evidence; live Notion/Obsidian mutation remains outside the fixture contract; external font/CDN availability is not product-authority evidence; the Orca native keypress delivery limitation above remains a runner limitation, not a product selector or focus contradiction
```

Only this report was written. No source, fixture, manifest, plan, package file,
or existing report was edited. All entered values were deterministic synthetic
fixture values; no real credential, bootstrap token, invitation, recovery code,
provider response, or user data was entered or captured.

## Runtime Ownership And Isolation

Read-only preflight found the full isolated range free. The worker recorded the
pre-existing CI owners before starting and did not request, signal, stop, or
proxy to them.

| Surface                       | Preflight  | Task owner                                | Final state                |
| ----------------------------- | ---------- | ----------------------------------------- | -------------------------- |
| CI Web `127.0.0.1:5173`       | PID `2956` | not owned                                 | PID `2956` still listening |
| CI Admin `*:3002`             | PID `3053` | not owned                                 | PID `3053` still listening |
| Web `127.0.0.1:5174`          | free       | exec session `46775`, Vite PID `28837`    | free                       |
| Fixture `127.0.0.1:3399-3406` | all free   | exec session `41428`, fixture PID `28701` | all free                   |

The fixture used:

```text
COLLAB_BROWSER_FIXTURE_PORTS=3399,3400,3401,3402,3403,3404,3405,3406
COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400
COLLAB_BROWSER_FIXTURE_DELAY_MS=10000
COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS=0
```

Vite used `--host 127.0.0.1 --port 5174 --strictPort` plus all eight documented
`COLLAB_*_ORIGIN` overrides: Team HTTP `3399`, Workspace HTTP `3400`, Chat RSC
`3401`, Workspace RSC `3402`, Team RSC `3403`, Report RSC `3404`, Report HTTP
`3405`, and Chat HTTP/socket `3406`. No override or fallback named `5173` or
`3002`.

The acceptance page was
`cfe6b9cd-6f8c-4e38-8bc0-8d371c83db49`. An earlier task page
`bafb0262-13e5-477c-90c5-3df57e17c288` was closed after a validator ordering
mistake waited for VP-06's post-`시작하기` surface before activating the Welcome
action. No verdict from that incomplete attempt was used. VP-06 was restarted
once on the acceptance page with the required real interaction and passed.

Before every accepted row or variant, the worker reset its scenario, set the
exact viewport, wrote only the accepted `collab:prefs` display snapshot, set
normal or reduced motion, cleared the prior cookie, set the literal HttpOnly
`collab_fixture` cookie, and only then navigated. Exact viewports were reapplied
before measurements so the Orca pane's physical size could not replace the
manifest viewport.

## VP-01 Through VP-18

| Row   | Independent evidence                                                                                                                                                                                                                                                                                                            | Result   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| VP-01 | `1440x900`, light/Midnight, Pretendard/default, normal motion. `onboarding-welcome[idle]` and `welcome-primary-action` were literal DOM matches, overflow was zero, and the cancellable Tab handoff moved focus from the Welcome heading to the primary action.                                                                 | **PASS** |
| VP-02 | `390x844`, light/Ivory, System UI/comfortable, reduced motion. Captured `onboarding-shell[pending]` with `route` and `status`, then the idle Welcome and primary action after the ten-second transition. Both frames had zero overflow, zero running animations, and no sub-44px visible target.                                | **PASS** |
| VP-03 | `834x1112`, dark/Midnight, SUIT/default. Real Welcome, unlock entry, and submit produced `setup-unlock-form[retryable-error]`; all five slots existed, focus moved to `error-summary`, and the sensitive field, document text, URL, and browser storage retained no canary.                                                     | **PASS** |
| VP-04 | `390x844`, dark/Cobalt, Noto Sans KR/comfortable, reduced motion. Real unlock reached `storage-provider-choice[success]`; provider list/option/name/state/details and the disabled choice existed, with zero overflow, zero running animations, and no target below 44px.                                                       | **PASS** |
| VP-05 | `1440x900`, light/Sage, Pretendard/compact. Real unlock and credential submission captured `credential-connection-form[pending]`, then `success` without advancing to schema review. All accepted slots existed; sensitive inputs cleared and the canary was absent from text, URLs, console, and browser storage after submit. | **PASS** |
| VP-06 | `834x1112`, dark/Aurora, System UI/default, reduced motion. The real Welcome transition rendered `schema-review-panel[terminal-error]` with compatible, missing, and conflict rows; every slot existed, confirm was disabled, and overflow/animation counts were zero.                                                          | **PASS** |
| VP-07 | `390x844`, light/Rose, SUIT/comfortable, reduced motion. Five deterministic fields and a real server submission produced `team-project-form[retryable-error]`; grouped slots existed, focus moved to `error-summary`, and overflow, animation, and sub-44px target counts were zero.                                            | **PASS** |
| VP-08 | Empty variant exposed `invitation-member-list[empty]`, `empty-state`, and add action. Populated variant used the real add-row action, focused the new user field, filled deterministic nonsecret identity data, reached `success`, exposed list/row/remove slots with role `member`, and issued no invitation.                  | **PASS** |
| VP-09 | `834x1112`, light/Midnight, Pretendard/default. Real empty-invitation continuation and completion captured `setup-review[pending]` with all six slots; the bounded response became `retryable-error`, focused `error-summary`, and retained zero overflow.                                                                      | **PASS** |
| VP-10 | `390x844`, dark/Midnight, System UI/comfortable, reduced motion. Anonymous storage failure exposed retryable recovery and all five public slots without `protected-action`; overflow, animations, and sub-44px targets were zero.                                                                                               | **PASS** |
| VP-11 | `1440x900`, dark/Cobalt, Pretendard/default, reduced motion. Storage-admin recovery exposed retryable recovery plus `storage-management-panel`, protected action, diagnostics, recovery action, and status; team-administration success was absent.                                                                             | **PASS** |
| VP-12 | `834x1112`, light/Ivory, Noto Sans KR/comfortable. Real invitation submission produced the generic `retryable-error`, all five slots, `error-summary` focus, and an empty field. Reload and re-entry kept it empty; no canary remained in text, URL, console, local storage, or session storage.                                | **PASS** |
| VP-13 | Loading variant captured exact `project-context[loading]` and status before delayed navigation. Empty exposed empty-state/action. Selection exposed success/list/action with the allowed Team and project IDs; the real primary action then entered AppFrame and removed project-context.                                       | **PASS** |
| VP-14 | Exact `390x844`, dark/Aurora, SUIT/default, reduced motion. Captured pending route/status, then the ready AppFrame. The menu measured `44x44`; every other visible interactive target was at least `44x44`; overflow and running animations were zero.                                                                          | **PASS** |
| VP-15 | `1440x900`, light/Sage, Pretendard/default. Owner session exposed team, member, and invitation administration success plus all four required slots; storage management was absent and overflow was zero.                                                                                                                        | **PASS** |
| VP-16 | `1440x900`, dark/Ember, Pretendard/default. Independent storage administrator exposed `storage-management-panel[success]` and all five slots; team-administration success was absent and overflow was zero.                                                                                                                     | **PASS** |
| VP-17 | `834x1112`, light/Rose, System UI/comfortable, reduced motion. Direct team-settings access exposed `forbidden-state[forbidden]` with heading, description, and return action; focus landed on heading and no protected success surface leaked.                                                                                  | **PASS** |
| VP-18 | `390x844`, dark/Midnight, Noto Sans KR/compact, reduced motion. Expired setup exposed retryable recovery plus nested unlock, all five recovery slots, and empty sensitive input; overflow, animations, and sub-44px targets were zero.                                                                                          | **PASS** |

Summary: **18 PASS, 0 REJECT**. Both VP-08 variants and all three VP-13
variants were executed. Pending-to-terminal transitions were captured for
VP-02, VP-05, VP-09, and VP-14 rather than inferred from their terminal frame.

## Console, Network, And Sensitive Boundary

The acceptance page's Orca network ledger contained `6,606` requests. Its only
authorities were `127.0.0.1:5174`, jsDelivr, Google Fonts, and Google font
assets. It contained:

- zero requests to loopback or localhost `5173` or `3002`;
- zero canary-bearing URLs;
- six canary-bearing request bodies, limited to the expected synthetic input
  mutations on `/bootstrap/unlock`, `/bootstrap/storage/test`,
  `/bootstrap/team`, and `/auth/invitations/redeem`;
- no canary in console, post-submit DOM text, browser storage, response-derived
  UI, or a persisted screenshot.

The synthetic canary's presence in those task-owned mutation bodies is the
intended form transport, not leakage. The fixture never logged headers, bodies,
cookies, query values, or plaintext. Its privacy-safe stdout sample contained
`926` request events received only on ports `3399`, `3400`, `3402`, and `3403`
and covered every accepted VP scenario/variant. Eight pre-existing, non-task
tabs also pointed at `5174` and contributed unrelated polling (including
`invitation-idle`) while the task runtime existed; they were neither used as
acceptance evidence nor closed. Literal cookies and the explicit page-scoped
Orca ledger isolate the reported matrix.

The page console ledger contained `66` entries: `44` debug and `22` info. After
excluding ordinary debug/info, actionable warnings/errors were zero and canary
occurrences were zero. Expected bounded `400`, `401`, `404`, and `503` fixture
responses belonged to the selected failure, permission, absent optional query,
and completion-ambiguity scenarios and produced no console warning/error.

## Command Families

```text
lsof -nP -iTCP:<port> -sTCP:LISTEN
COLLAB_BROWSER_FIXTURE_PORTS=3399,...,3406 COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT=3400 COLLAB_BROWSER_FIXTURE_DELAY_MS=10000 COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS=0 node .../75-browser-fixture.mjs
COLLAB_TEAM_HTTP_ORIGIN=http://127.0.0.1:3399 ... COLLAB_CHAT_HTTP_ORIGIN=http://127.0.0.1:3406 npm --prefix apps/web/react run dev -- --host 127.0.0.1 --port 5174 --strictPort
orca tab create|switch|close --json
orca exec --page <id> --command "set viewport <w> <h>" --json
orca exec --page <id> --command "set media reduced-motion|no-preference" --json
orca exec --page <id> --command "cookies set collab_fixture <scenario> --url http://127.0.0.1:5174 --httpOnly --sameSite Strict" --json
orca goto|reload|eval|snapshot|focus --page <id> --json
orca network|console --page <id> --json
POST http://127.0.0.1:3399/__fixture/reset?fixture=<scenario>
```

The fixture and Vite listeners started successfully. No product source or
package validation command was necessary for this read-only browser evidence
slice; report 93 already records the correction's source gates, while this
report independently proves its full-matrix runtime result.

## Cleanup And Final Decision

- Reset all `31` manifest scenario keys; every reset returned HTTP `204`.
- Cleared the acceptance page's local and session storage and verified both
  lengths were zero.
- Cleared cookies and verified the page cookie list was empty.
- Closed only the two task-created pages; all eight pre-existing tabs remained.
- Stopped only task exec sessions `46775` and `41428`.
- Verified `5174` and every fixture port `3399-3406` were free afterward.
- Verified CI PID `2956` still owned `5173` and CI PID `3053` still owned
  `3002`.

The report 93 target-size correction passes the complete independent accepted
matrix. No current VP row contradicts its component, state, slot, focus,
permission, sensitive-value, overflow, narrow-target, or reduced-motion
contract. Browser acceptance for this post-target slice is therefore
**ACCEPT**.
