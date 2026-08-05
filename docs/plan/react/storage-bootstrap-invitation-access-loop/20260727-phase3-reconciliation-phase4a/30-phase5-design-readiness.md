# Phase 5 Design Readiness Audit

## Decision

- Run: `20260727-phase3-reconciliation-phase4a`
- Audit date: `2026-07-27`
- Result: **design contract ready for coordinator review; React implementation
  not ready**
- Safe next action: **lock this route/state, capability, component, selector,
  and review contract during the Phase 5 design fan-in**
- First later code slice: **serial Web startup routing only, after the
  bootstrap/session/capability/error HTTP DTOs are frozen**
- Visual parity status: **matrix specified; target/current captures do not yet
  exist**

The current source still has the Phase 0 startup deadlock and capability gaps.
The new Phase 4A work adds an internal Admin bootstrap-operation journal, but it
does not add HTTP routes, a setup-progress read model, a capability-bearing
session, a completion exchange, or Web composition. The journal's three steps
(`team-storage`, `workspace-storage`, and `first-directory`) also cannot by
themselves select every UI step required by the active plan.

Therefore this packet is a Frontend Design Source promotion artifact, not
permission to infer Web DTOs or start visual implementation. It makes the
stable design intent exact and identifies the remaining contract locks.

## Scope And Evidence

Reviewed:

- the active plan's accepted target decisions, scenarios, bootstrap state
  model, capability matrix, HTTP draft, React contract, Phase 5 sequence, test
  scenarios, and stop conditions;
- the accepted Phase 0 Web/Display finding packet and fan-in;
- the current run contract and the predecessor Phase 4 readiness packet;
- the repository-local Frontend Design Source and Visual Parity workflows;
- the generated personal design agent instructions and skill manifest;
- current React startup/session/query routing, authenticated query mount
  behavior, Preset storage UI and workflows, shared settings/shell styles,
  shared design-system bundle, and supporting Display System;
- current Admin security-control domain/application state, including the
  in-flight durable bootstrap-operation journal.

No browser, server, provider, external endpoint, screenshot tool, generated
bundle, source test, or product build was run. This review changed only this
document.

## Current Source Reconciliation

The Phase 0 findings remain current:

1. `App.tsx` requests only `/auth/session`, then mounts the development user
   picker and `/auth/users` when unauthenticated. There is no bootstrap query or
   startup state machine.
2. `AuthSessionDto` still carries only `authenticated` plus user identity. It
   has no memberships, selected scope, team role, system permissions, or
   readiness projection.
3. `WorkspaceLoader` gates the project snapshot on team/project/user IDs, but
   the Sidebar RSC slots, dashboard storage status, dashboard RSC slots, and
   revision poller have weaker mount gates.
4. every authenticated user can see the settings entry and Storage category;
   `useStorageStatusQuery` has no `storage:manage` predicate.
5. `StoragePanel` still calls Team and Workspace storage endpoints directly,
   holds active team/project/user scope, and triggers project-scoped refreshes.
   It is not a bootstrap workflow.
6. `verifiedNotionToken` and `verifiedObsidianKey` are still retained as raw
   strings in a process-wide Zustand store. The forms can pass those values
   back into `MaskedTokenField`, which exposes a prefix. This is a hard stop for
   onboarding reuse and must also be removed from authenticated storage
   management.
7. `AdapterCard` and provider-form anatomy remain useful presentation evidence,
   but field labels, field-linked errors, live regions, focus movement, and
   disclosure semantics are incomplete.
8. the Display System still provides the required semantic colors, typography,
   spacing, radii, elevation, motion, focus, theme, font, and type-scale
   foundations. Its canonical CSS and the generated design-system mirrors match
   at this audit point.
9. no React `data-component` or `data-slot` selectors, onboarding component
   registry, UI automation, visual baseline, or onboarding capture pair exists.
10. reduced-motion handling remains limited to the RSC spinner; shared shell
    and settings animations do not have a general reduced-motion override.
11. the generated personal `design-review` path remains absent. The local
    Frontend Design Source and Visual Parity packages are the guaranteed
    workflows and are sufficient for this gate.

## Promoted Onboarding Design Brief

### Audience

- a first bootstrap operator who becomes the first team owner and initial
  `storage:manage` principal;
- an invited observer or member;
- a returning authenticated user;
- a team owner who may manage members but may not manage storage;
- a storage administrator who may recover storage but may not be a team owner.

### Primary actions

- Welcome: `시작하기`;
- setup: unlock, choose provider, test, provision, save team/project, optionally
  add invitation rows, review, and complete;
- invited access: redeem one invitation code;
- returning access: confirm or choose authorized project context;
- recovery: retry safe server work, or open protected storage recovery when the
  session has `storage:manage`.

Each surface has one primary action. Back, cancel, retry, edit, rotate, revoke,
and destructive actions remain visually secondary or destructive.

### Tone And Hierarchy

The tone is calm, operational, and security-explicit rather than promotional.
The reading order is:

1. Collab.AI identity and route purpose;
2. durable setup progress or current system state;
3. the one required decision or form;
4. asynchronous status and field/error guidance;
5. primary action, then secondary navigation;
6. protected recovery or escalation guidance only when authorized.

### Responsive intent

The same semantic order is preserved at every width. Desktop may use a
stepper/content split; intermediate widths compress the rail; narrow widths
stack progress, content, and actions without hiding a required step or relying
on horizontal form scrolling.

### Non-goals

- redesigning `AppFrame`, Sidebar, dashboard, mission, document, agent, or
  collaboration surfaces;
- moving onboarding workflow state into Display System;
- treating team `owner` as `storage:manage`;
- adding passwords, Passkeys, OIDC, email delivery, or invitation
  administration before its backend contract;
- exposing provider diagnostics, secret values, invitation plaintext, or
  internal operation metadata to public users;
- copying current login-card literals or using exact screenshot dimensions as
  product truth.

### Dynamic data policy

Names, IDs, paths, provider resources, timestamps, counts, error correlation
references, and invitation rows are runtime values. Contracts promote their
slot and overflow policy, never an exact value. Credentials, bootstrap tokens,
recovery material, and invitation codes are sensitive inputs and are excluded
from captured artifacts entirely.

## Authority Projection

UI visibility is a projection of server decisions and is never authorization.
Team role and system permission are separate axes.

| Principal/state                | Team member UI                                                | Team invitation UI                                                  | Redacted storage health      | Protected storage diagnostics/test/configure/recovery |
| ------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------- |
| Public                         | none                                                          | invitation redemption only after `시작하기` on a ready installation | coarse bootstrap status only | none                                                  |
| Setup session                  | first-team and optional invitation rows inside bootstrap only | bootstrap invitation rows only                                      | setup-step result only       | pre-completion setup storage operations only          |
| Observer                       | none                                                          | none                                                                | visible                      | hidden; protected request must return `403`           |
| Member                         | none                                                          | none                                                                | visible                      | hidden; protected request must return `403`           |
| Owner without `storage:manage` | member and invitation administration                          | issue/rotate/revoke after Phase 6A                                  | visible                      | hidden; protected request must return `403`           |
| `storage:manage` without owner | none                                                          | none                                                                | visible                      | visible                                               |
| Owner plus `storage:manage`    | member and invitation administration                          | issue/rotate/revoke after Phase 6A                                  | visible                      | visible                                               |

Consequences:

- settings categories must be derived from capabilities, not filtered after a
  protected panel mounts;
- an owner-only session must never fetch credential details or protected
  storage diagnostics;
- a storage administrator must not gain team invitation/member controls unless
  the same session is also an owner of the selected team;
- direct navigation to a disallowed protected surface renders a stable
  forbidden/not-found presentation and performs no protected fetch;
- redacted health and credential management are different components and
  different queries.

## Exact Startup Route State

The active plan's route names remain the product vocabulary. One explicit
`forbidden` state is added because the React contract requires a forbidden
presentation even though it was omitted from the earlier text diagram.

```ts
type StartupRoute =
  | 'checking'
  | 'welcome'
  | 'setup-unlock'
  | 'setup-storage'
  | 'setup-team'
  | 'setup-members'
  | 'setup-review'
  | 'invitation-entry'
  | 'project-context'
  | 'ready'
  | 'recoverable-error'
  | 'terminal-error'
  | 'forbidden';
```

`welcome` is the stable public entry after the coarse status check.
`시작하기` is the only event that branches a public visitor into setup,
invitation entry, or storage-unavailable guidance. A valid returning session
may bypass Welcome only after the status and session projections have both been
checked.

### Route/state matrix

| Priority | Server-projected input                                                | Route                                                 | Allowed requests                                           | Required presentation/transition                                        |
| -------: | --------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------- |
|        1 | bootstrap status unknown/loading                                      | `checking`                                            | `GET /bootstrap/status` only                               | inert status announcement; no storage/team/user fetch                   |
|        2 | bootstrap status request failed and error is retryable                | `recoverable-error`                                   | retry bootstrap status only                                | retry action; retain no setup form data                                 |
|        3 | bootstrap status response malformed, unsupported, or non-retryable    | `terminal-error`                                      | none except a fresh status check chosen by the user        | fail closed with operator guidance                                      |
|        4 | status known; session projection still loading                        | `checking`                                            | `GET /auth/session`                                        | no team/project/storage/RSC request                                     |
|        5 | `uninitialized`; no valid setup session                               | `welcome`, then `setup-unlock` after `시작하기`       | unlock only after user action                              | bootstrap token field starts empty                                      |
|        6 | `configuring`; no valid setup session                                 | `welcome`, then `setup-unlock`                        | unlock/resume claim only                                   | explain that durable work exists; do not infer the last step locally    |
|        7 | valid setup session plus server setup route `storage`                 | `setup-storage`                                       | setup status, storage test/provision                       | provider choice, empty secret field, projected receipts                 |
|        8 | valid setup session plus server setup route `team`                    | `setup-team`                                          | setup status and first-directory command                   | administrator/team/project form; stable IDs remain server-owned         |
|        9 | valid setup session plus server setup route `members`                 | `setup-members`                                       | setup status and bootstrap invitation command              | optional rows; empty is valid                                           |
|       10 | valid setup session plus server setup route `review`                  | `setup-review`                                        | setup status and completion command                        | redacted review only; no credential echo                                |
|       11 | setup session expires/revokes during a step                           | `setup-unlock`                                        | coarse status and unlock/resume claim                      | clear every sensitive field; focus expiry summary                       |
|       12 | completion response is lost or ambiguous                              | `checking`                                            | refetch status, operation, then session                    | never submit a second bootstrap from browser memory                     |
|       13 | `ready`; unauthenticated visitor                                      | `welcome`, then `invitation-entry` after `시작하기`   | invitation redemption only after user action               | one code field; generic failure shape                                   |
|       14 | `ready`; explicit local `dev-picker` mode                             | `welcome`, then compatibility picker after `시작하기` | `/auth/users` and `/auth/login` only in that mode          | picker is labelled development compatibility, never production fallback |
|       15 | `ready`; valid session; membership/context revalidation pending       | `checking`                                            | session, membership, personal context                      | no shell, RSC, storage, revision, or workspace fetch                    |
|       16 | `ready`; valid session; membership valid; no selected allowed project | `project-context`                                     | allowed navigation/projects only                           | choose from authorized projects; no arbitrary ID input                  |
|       17 | `ready`; valid session; membership and team/project context valid     | `ready`                                               | capability-gated authenticated queries                     | mount `AppFrame` and workspace loaders                                  |
|       18 | `storage-error`; unauthenticated                                      | `welcome`, then `recoverable-error`                   | coarse status retry only                                   | unavailable guidance; no protected recovery action                      |
|       19 | `storage-error`; authenticated without `storage:manage`               | `recoverable-error`                                   | session plus redacted health                               | unavailable guidance; no credential/diagnostic fetch                    |
|       20 | `storage-error`; authenticated with `storage:manage`                  | `recoverable-error`                                   | protected diagnostics/recovery after capability projection | protected recovery action and announced outcome                         |
|       21 | direct protected route without required role/permission               | `forbidden`                                           | no protected data request                                  | stable forbidden/not-found surface; return focus to safe navigation     |
|       22 | current route contradicts a newer server projection                   | route selected by newest projection                   | refetch only the newly allowed contract                    | server wins; local Back cannot bypass durable state                     |

The missing Phase 4 contract is an exact transport-neutral setup projection
that can select rows 7–10. The browser must not derive those rows from journal
step booleans or its own completed-step array.

## Setup-Storage Substate

`setup-storage` contains presentational substates but remains one server-owned
route:

```text
provider-choice
  -> credential-entry
  -> testing
  -> test-succeeded
  -> schema-review
  -> provisioning
  -> provision-succeeded
  -> retryable-failure
  -> terminal-failure
```

Provider choice and unsubmitted field text may be local component state.
Test/provision success, durable progress, and the next route are server
projections. Back may revisit permitted presentation but cannot undo or skip a
durable server step.

## Authorized Query Readiness Matrix

| Query/mutation                                        | Minimum readiness                                                              | Explicitly disabled when                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| bootstrap status                                      | app mounted                                                                    | never; this is the first request                       |
| auth session                                          | bootstrap status resolved                                                      | status unresolved                                      |
| dev auth users/login                                  | status `ready`, unauthenticated, explicit `dev-picker`, user chose `시작하기`  | all production/session-mode states                     |
| setup unlock                                          | `uninitialized`/`configuring`, user chose `시작하기`                           | `ready`, pending status, existing valid setup mutation |
| setup progress/operation                              | valid setup session                                                            | public, expired/revoked setup session                  |
| setup storage test/provision                          | setup route `storage`, valid setup session                                     | any other setup route or pending mutation              |
| setup team/project                                    | setup route `team`, valid setup session                                        | any other route                                        |
| setup invitation rows                                 | setup route `members`, valid setup session                                     | any other route                                        |
| bootstrap complete                                    | setup route `review`, server validation complete                               | any missing/failed mandatory server step               |
| invitation redemption                                 | status `ready`, unauthenticated, user chose `시작하기`                         | configuring, storage error, authenticated session      |
| personal settings                                     | valid authenticated session and ready installation                             | setup/public/storage-error before authorized recovery  |
| team navigation/project list                          | membership revalidated                                                         | no membership or forbidden team                        |
| project workspace                                     | status `ready`, session valid, membership valid, allowed team/project selected | any missing predicate                                  |
| revision poller                                       | same full predicate as project workspace                                       | team ID alone                                          |
| Team/Board RSC slots                                  | same required scope/capability as their corresponding read                     | empty IDs or pre-ready state                           |
| redacted storage health                               | authenticated allowed context                                                  | public/setup unless setup-specific receipt             |
| protected storage diagnostics/test/configure/recovery | session contains `storage:manage`                                              | owner/member/observer without the permission           |
| team members/invitations                              | owner of selected team                                                         | `storage:manage` alone, member, observer               |

All identity, membership, capability, and bootstrap transitions bypass normal
stale windows and invalidate the relevant plan keys. A successful bootstrap
must refetch `bootstrap-status` and `auth-session` before enabling any other
authenticated key.

## Component Contract And Reuse Map

| Contract component         | Stable anatomy and responsibility                                                           | Current evidence/reuse                                                 | Extraction decision                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `WelcomeShell`             | brand, heading, description, primary action, optional safe status                           | `GateMessage` and login card show only rough hierarchy                 | new product-local component; do not copy inline literals                                                           |
| `SetupStepper`             | ordered step labels, current/completed/blocked states, narrow summary                       | settings nav/tabs demonstrate action hierarchy                         | new component; server projection selects current step                                                              |
| `SetupUnlockForm`          | bootstrap-token label, instruction, field error, submit status                              | native labels in current login/project forms                           | new; sensitive field starts empty and is never cached                                                              |
| `StorageProviderChoice`    | provider options, state label, description, disclosure/selection semantics                  | `AdapterCard` anatomy and `ADAPTER_META`                               | extract presentation only; replace authenticated status wording and add ARIA contract                              |
| `CredentialConnectionForm` | provider instructions, labelled endpoint/secret fields, reveal control, test action, result | Notion/Obsidian form anatomy and `stm-setup-*` grammar                 | extract stateless field/presentation primitives; do not reuse form state, callbacks, DTO, or verified-secret props |
| `SchemaReviewPanel`        | required resources, compatible/existing/missing/conflict rows, confirmation                 | `.stm-schema-check*` visual grammar exists; no complete React contract | new product-local component                                                                                        |
| `TeamProjectForm`          | administrator, team, and first-project fields with linked errors                            | `ProjectSetupScreen` proves native label/select reading order          | new; no current authenticated navigation/dashboard query reuse                                                     |
| `InvitationMemberList`     | optional rows, role choice limited to member/observer, add/remove, empty state              | team-member card is visual evidence only                               | new; no invitation secret/code slots                                                                               |
| `InvitationCodeEntry`      | one normalized code field, generic error, submit status                                     | no current equivalent                                                  | design contract now; implementation waits for Phase 6A                                                             |
| `SetupReview`              | redacted provider, resource, admin/team/project, invitation count, edit links, completion   | settings rows/surfaces                                                 | new; credentials and bootstrap token are never rendered                                                            |
| `SetupRecoveryState`       | severity, safe summary, retry/escalation action, correlation reference                      | `SlotError`, status bars, mutation toast                               | new product-local composition using existing feedback grammar                                                      |
| `StorageHealthSummary`     | redacted provider health and unavailable guidance                                           | current status rows                                                    | split from credential management; safe for authenticated roles                                                     |
| `StorageManagementPanel`   | diagnostics, credential replace, test, configure, reload, transfer/recovery                 | current `StoragePanel`                                                 | replace orchestration with one Admin facade; mount/fetch only for `storage:manage`                                 |
| `ForbiddenState`           | safe heading, no protected detail, return action                                            | no reusable component                                                  | new; stable presentation for direct navigation                                                                     |

The reusable boundary is presentation and field anatomy only. These current
parts are explicitly outside it:

- `StoragePanel`;
- `useStorageStatusQuery` and the merged Team/Workspace status DTO;
- `testNotion`/`testObsidian`;
- `save-storage-settings.ts`;
- active team/project/user scope;
- work-area discovery;
- session-wide verified-secret Zustand state;
- project/RSC refresh effects.

## Token-Use Map

| UI role                | Existing semantic variables                                                                                                                                   | Components                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| page canvas/backdrop   | `--bg`, `--bg-overlay`                                                                                                                                        | Welcome, setup, recovery                           |
| primary surface        | `--bg-elev-1`, `--border`, `--border-strong`, `--radius-lg`, `--shadow-lg`                                                                                    | shell/card/form/review                             |
| nested/subtle surface  | `--bg-elev-2`, `--bg-subtle`, `--bg-inset`, `--radius-md`, `--shadow-sm`                                                                                      | provider option, review group, empty state         |
| primary/secondary text | `--fg-strong`, `--fg`, `--fg-muted`, `--fg-subtle`, `--fg-disabled`                                                                                           | all                                                |
| primary action         | `--primary`, `--primary-hover`, `--primary-press`, `--fg-on-primary`                                                                                          | one primary action per step                        |
| selected/soft emphasis | `--primary-soft`, `--primary-soft-fg`                                                                                                                         | selected provider, current step                    |
| borders/focus          | `--border`, `--border-strong`, `--border-focus`, global `:focus-visible`                                                                                      | fields, buttons, rows                              |
| success                | `--success`, `--success-soft`                                                                                                                                 | connection/provision/complete receipts             |
| warning/retryable      | `--warn`, `--warn-soft`                                                                                                                                       | resumable partial work, expiry warning             |
| danger/terminal        | `--danger`, `--danger-soft`                                                                                                                                   | terminal error, destructive action                 |
| informational          | `--info`, `--info-soft`                                                                                                                                       | setup guidance and redacted health                 |
| typography             | `--text-caption`, `--text-body-sm`, `--text-body`, `--text-title-sm`, `--text-title-md`, `--text-title`, `--text-display`; `--fw-*`; `--lh-*`; `--tracking-*` | all text roles                                     |
| spacing                | `--space-2` through `--space-10`                                                                                                                              | gaps, padding, section rhythm                      |
| radius/elevation       | `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-pill`; `--shadow-sm`, `--shadow-md`, `--shadow-lg`                                                     | controls, cards, badges, shell                     |
| motion                 | `--dur-fast`, `--dur-base`, `--dur-slow`, `--ease`                                                                                                            | focus-neutral disclosure and status transitions    |
| code/identifier        | `--font-mono`                                                                                                                                                 | safe endpoint origin or correlation reference only |

Feature CSS may define layout-only values such as content max width or grid
tracks once at the onboarding root. It may not define a second palette,
typography scale, spacing scale, radius scale, shadow grammar, focus ring, or
motion curve.

## Bounded Gaps

| Gap                                                                               | Classification                            | Required resolution                                                                                                 |
| --------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `P5-G01` Web-facing bootstrap DTOs are absent                                     | blocking contract gap                     | freeze bootstrap status, setup progress, completion, session capability, and bounded error DTOs before routing code |
| `P5-G02` Phase 4A journal cannot select every UI step                             | blocking contract gap                     | add a transport-neutral setup projection; do not expose raw journal records                                         |
| `P5-G03` completion response-loss/session/recovery exchange is not frozen         | blocking security gap                     | define refetch/reissue semantics before enabling Complete                                                           |
| `P5-G04` no capability-bearing authorized Web context                             | blocking authorization gap                | project memberships, selected scope, team role, and system permissions from server                                  |
| `P5-G05` post-session queries have inconsistent readiness predicates              | blocking implementation gap               | one pure readiness selector used by workspace, revision, storage, and RSC consumers                                 |
| `P5-G06` raw verified storage secrets live in Zustand and return to masked fields | blocking security gap                     | delete that lifetime model; use component-local empty inputs and server-held opaque secret references               |
| `P5-G07` storage provider forms lack complete accessibility semantics             | blocking component gap                    | labelled inputs, description/error IDs, live feedback, disclosure semantics, and focus movement                     |
| `P5-G08` no reusable public React form/feedback primitive exists                  | bounded Display System/component gap      | keep first implementation product-local using existing tokens; promote only after repeated proven reuse             |
| `P5-G09` shared settings/shell animations lack reduced-motion coverage            | blocking validation gap for reused motion | add component-local reduced-motion rules; global override needs separate serial shared-style ownership              |
| `P5-G10` no stable onboarding selector registry or captures exist                 | blocking visual gate                      | implement selectors, then materialize target/current pairs before parity scoring                                    |
| `P5-G11` no Web component-test or Playwright UI harness is configured             | blocking test-infrastructure gap          | select a separate bounded test-harness slice; do not hide root/package changes in Phase 5 UI                        |
| `P5-G12` personal `design-review` manifest path is broken                         | non-blocking generated-agent drift        | repair separately; local Visual Parity workflow owns review                                                         |

No current evidence justifies editing global Display System tokens. `P5-G08` is
a primitive/promotion gap, not a reason to add global tokens before a component
proves repeated reuse.

## Async, Error, Empty, Disabled, And Forbidden Matrix

Server `retryable` and bounded error kind decide recovery. The UI must not guess
retryability from provider text.

| Operation/surface            | Loading/pending                                                    | Success/empty                                                         | Retryable error                                               | Terminal/forbidden                                                                                     | Focus and announcement                                    |
| ---------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| bootstrap status             | full gate; only status request active                              | status selects Welcome or returning flow                              | retry status                                                  | malformed/unsupported status fails closed                                                              | polite loading; retry/terminal heading receives focus     |
| session check                | keep gate inert                                                    | unauthenticated is expected, authenticated proceeds to revalidation   | retry safe session lookup                                     | contradictory/unsafe session is terminal                                                               | polite status; no focus churn on short check              |
| Welcome                      | primary action disabled only while branch resolution is pending    | stable `시작하기`                                                     | retry branch status                                           | storage unavailable routes to safe guidance                                                            | heading on entry; button is native                        |
| unlock                       | disable submit during request; preserve non-secret formatting only | valid setup session routes from server projection                     | generic invalid/expired/rate-limit message with allowed retry | already ready, revoked, or conflict follows server projection                                          | field error linked; summary focused; result announced     |
| provider choice              | disable other choices during test/provision                        | no provider is an explicit empty/default state                        | restore choice when safe                                      | unsupported provider is terminal for that option                                                       | radiogroup/disclosure semantics; selected state announced |
| credential validation        | test button pending; secret input disabled                         | accepted result shows safe capabilities/receipts; secret field clears | unavailable/time-out with re-entry action                     | read-only, incompatible version/schema, conflict, or cleanup-required follows server `retryable=false` | status live region; field/summary association             |
| schema review/provision      | lock duplicate provision and Back that would race                  | compatible/existing/missing rows; zero additions can be valid         | partial safe receipts plus retry                              | destructive mismatch/read-only/conflict terminal                                                       | changed summary focused; receipt announced                |
| team/project form            | save pending                                                       | valid save routes from projection                                     | bounded validation/concurrency retry                          | stable-ID divergent identity conflict                                                                  | first invalid field after summary                         |
| invitation member rows       | row add/remove remains local until submit                          | zero rows is explicit valid empty state                               | row validation can be corrected                               | duplicate identity/invalid role blocks submit                                                          | row errors linked; removal returns focus predictably      |
| review/complete              | Complete disabled until server says valid; one in-flight request   | refetch status/session, clear all drafts, then context/ready          | response-loss goes to checking/reconciliation                 | premature/contradictory completion returns projected step; forbidden setup session returns unlock      | polite progress; success heading only after refetch       |
| invitation entry             | pending submit; no validity hint before submit                     | success refetches session/context                                     | generic retry guidance                                        | invalid/expired/revoked/reused share one public failure; rate limit does not enumerate                 | generic error linked and announced                        |
| project context              | project query pending after membership                             | allowed list; no projects is an explicit empty state                  | retry allowed-project read                                    | foreign/disallowed project is forbidden                                                                | heading then first allowed control                        |
| redacted storage health      | skeleton/status without layout shift                               | healthy/degraded/empty safe health                                    | retry health                                                  | never reveals diagnostics                                                                              | polite health changes                                     |
| protected storage management | capability check before mount                                      | redacted configured indicator; secret inputs empty                    | protected retry by server contract                            | no `storage:manage`: omit navigation, no fetch, forbidden direct route                                 | forbidden heading focus; recovery result announced        |
| team administration          | owner check before mount                                           | member/invitation empty states                                        | safe list/mutation retry                                      | member/observer or storage admin without owner: forbidden                                              | list changes announced                                    |
| route transition             | current primary action pending                                     | new route from latest server projection                               | recoverable route                                             | terminal/forbidden route                                                                               | focus new `h1`; reduced motion never delays usability     |

Disabled controls retain an adjacent explanation when the reason is not obvious.
Color is never the only state signal. Pending content must not replace the
primary layout with a differently sized surface.

## Secret And Sensitive-Value Lifetime

This contract is mandatory for both bootstrap and authenticated storage
management:

1. credential, bootstrap-token, recovery-material, and invitation-code fields
   mount empty; server reads never supply a form `value`, `defaultValue`,
   placeholder fragment, mask prefix, or accessibility description derived
   from the secret;
2. credentials live only in the mounted field component until submission.
   They do not enter Zustand, React Query, mutation status stores, route state,
   URLs, query keys, browser persistence, logs, analytics, snapshots, captured
   DOM attributes, or generated artifacts;
3. after a credential-bearing request settles, clear the field. A retry
   requires re-entry unless an already accepted server-held secret reference
   allows a credential-free operation;
4. also clear on provider switch, Back, Cancel, setup-session expiry, logout,
   unmount, success, terminal error, and forbidden transition;
5. server success returns only a safe receipt and opaque/redacted configured
   state. Render “자격증명 저장됨” from that boolean/reference state, never by
   masking a returned or retained raw value;
6. password reveal is local, defaults hidden, uses `aria-pressed`, and is reset
   to hidden whenever the value clears;
7. public errors, field errors, diagnostics, and correlation references must
   not contain provider response bodies or submitted values.

`MaskedTokenField` is not reusable in its current form. Its visual anatomy may
be retained only after it accepts a redacted status label rather than a token.

## Accessibility Contract

- use one `main` landmark and one visible `h1` per startup route;
- represent the stepper as an ordered list with `aria-current="step"`; completed
  styling does not imply the browser owns completion;
- every input has a persistent `<label>`/`htmlFor`; help and error nodes use
  stable IDs referenced by `aria-describedby`;
- invalid fields set `aria-invalid="true"`;
- error summaries use `role="alert"`, `tabIndex={-1}`, link to fields, and
  receive focus after failed submit; field focus follows only after the user
  activates a summary link or when a single local field error is the result;
- progress and non-blocking results use `role="status"` and
  `aria-live="polite"`; terminal errors may use `role="alert"`;
- focus moves to the new route heading after a successful step transition and
  returns to the invoking control when a disclosure/dialog closes;
- provider options use native buttons/radios with `aria-checked` or
  `aria-pressed`; expandable details also provide `aria-expanded` and
  `aria-controls`;
- no clickable `div`, color-only status, placeholder-only label, or
  title-only icon control is accepted;
- keyboard order matches visual order; Back precedes the primary action in DOM
  and reading order only when both are present;
- narrow controls provide at least a 44px target even when desktop density uses
  the established 32–38px visual control grammar;
- setup remains usable at 200% zoom and with long Korean/English labels;
- forbidden and storage-error guidance never identifies a secret, invitation,
  user directory entry, or inaccessible team;
- sensitive values must be absent from the accessibility tree after submit, not
  merely visually obscured.

## Responsive, Theme, Font, And Motion Rules

### Layout bands

| Band         | Exact review viewport | Required behavior                                                                                                                     |
| ------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| narrow       | `390 × 844`           | one column; stepper collapses to current/total summary; full-width actions; no horizontal form scroll; safe-area-aware bottom spacing |
| intermediate | `834 × 1112`          | compact progress rail or top stepper; content remains one readable column; provider metadata and status wrap without overlap          |
| desktop      | `1440 × 900`          | progress/content split permitted; content max width prevents stretched forms; primary action remains in reading order                 |

Boundary checks also cover `520`, `760`, `761`, `900`, `901`, `1099`, `1280`,
and `1281` CSS pixels because those are current shared-source transition
points. A boundary check is not automatically a visual baseline.

### Theme and font rules

- supported light combinations: Midnight, Ivory, Sage, and Rose;
- supported dark combinations: Midnight, Aurora, Ember, and Cobalt;
- supported fonts: Pretendard, SUIT, Noto Sans KR, and System UI;
- supported scales: compact, default, and comfortable;
- never force a light foreground, `#fff`, or a literal provider/status color;
  use `--fg-on-primary` and semantic intent tokens;
- cards, borders, status fills, focus, disabled text, and code fragments must
  remain legible in every legal mode/theme pair;
- the comfortable scale must not clip step labels, action text, or field help;
- System UI and Noto Sans KR are required overflow sentinels, not optional
  polish.

### Motion rules

- only opacity and small non-essential disclosure/step translations may animate;
- durations and easing use `--dur-*` and `--ease`;
- pending status never relies on rotation alone;
- under `prefers-reduced-motion: reduce`, remove transforms, smooth scrolling,
  auto-progress motion, spinner rotation, and animated focus movement; show a
  static progress indicator immediately;
- motion completion never gates focus, request dispatch, route availability, or
  error visibility.

## Stable Selector Map

Selectors describe component identity and slots, never runtime identity.

| `data-component`             | Required `data-slot` values                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `startup-router`             | `route`                                                                                                 |
| `welcome-shell`              | `brand`, `heading`, `description`, `primary-action`, `status`                                           |
| `setup-stepper`              | `step-list`, `step`, `current-step`, `progress-summary`                                                 |
| `setup-unlock-form`          | `heading`, `token-field`, `field-help`, `error-summary`, `primary-action`                               |
| `storage-provider-choice`    | `provider-list`, `provider-option`, `provider-name`, `provider-state`, `provider-details`               |
| `credential-connection-form` | `endpoint-field`, `secret-field`, `secret-visibility`, `test-action`, `test-status`, `error-summary`    |
| `schema-review-panel`        | `resource-list`, `resource-row`, `resource-state`, `confirm-action`, `status`                           |
| `team-project-form`          | `administrator-fields`, `team-fields`, `project-fields`, `error-summary`, `primary-action`              |
| `invitation-member-list`     | `member-list`, `member-row`, `empty-state`, `add-action`, `remove-action`                               |
| `setup-review`               | `storage-summary`, `team-summary`, `project-summary`, `invitation-summary`, `complete-action`, `status` |
| `setup-recovery-state`       | `severity`, `heading`, `description`, `retry-action`, `protected-action`, `correlation-reference`       |
| `invitation-code-entry`      | `code-field`, `field-help`, `error-summary`, `primary-action`, `status`                                 |
| `project-context`            | `project-list`, `empty-state`, `primary-action`, `status`                                               |
| `storage-health-summary`     | `provider`, `health`, `description`, `status`                                                           |
| `storage-management-panel`   | `diagnostics`, `configured-state`, `credential-form`, `recovery-action`, `status`                       |
| `forbidden-state`            | `heading`, `description`, `return-action`                                                               |

Allowed state attributes use closed non-sensitive enums such as
`data-state="loading|success|empty|retryable-error|terminal-error|forbidden"`.
Never put user/team/project IDs, names, paths, credentials, invitation codes,
tokens, error messages, or provider response text in selector values.

Credential and invitation input wrappers additionally use
`data-visual-sensitive="true"`. Capture preflight must prove the input value is
empty; masking a populated secret is not sufficient for an accepted artifact.

## Visual Parity Review Matrix

The target is the accepted component/state contract plus representative
Collab.AI shell/settings grammar, not exact mock content. Each row needs a
target/current pair, selector preflight, dynamic-slot declaration, and
secret-empty assertion before scoring.

| ID      | Viewport | Mode/theme     | Font/scale               | Motion  | Route/component state                                                     |
| ------- | -------- | -------------- | ------------------------ | ------- | ------------------------------------------------------------------------- |
| `VP-01` | 1440×900 | light/Midnight | Pretendard/default       | normal  | Welcome default and focus                                                 |
| `VP-02` | 390×844  | light/Ivory    | System UI/comfortable    | reduced | Welcome wrapping and pending branch                                       |
| `VP-03` | 834×1112 | dark/Midnight  | SUIT/default             | normal  | setup unlock field error and summary focus                                |
| `VP-04` | 390×844  | dark/Cobalt    | Noto Sans KR/comfortable | reduced | provider choice selected/disabled                                         |
| `VP-05` | 1440×900 | light/Sage     | Pretendard/compact       | normal  | credential test pending/success with empty secret after submit            |
| `VP-06` | 834×1112 | dark/Aurora    | System UI/default        | reduced | schema review compatible/missing/terminal conflict                        |
| `VP-07` | 390×844  | light/Rose     | SUIT/comfortable         | reduced | team/project validation error                                             |
| `VP-08` | 1440×900 | dark/Ember     | Noto Sans KR/compact     | normal  | invitation-member empty and populated rows                                |
| `VP-09` | 834×1112 | light/Midnight | Pretendard/default       | normal  | review plus completion pending                                            |
| `VP-10` | 390×844  | dark/Midnight  | System UI/comfortable    | reduced | storage-error guidance without protected action                           |
| `VP-11` | 1440×900 | dark/Cobalt    | Pretendard/default       | reduced | storage-admin recovery with protected action                              |
| `VP-12` | 834×1112 | light/Ivory    | Noto Sans KR/comfortable | normal  | invitation entry generic failure                                          |
| `VP-13` | 1440×900 | light/Midnight | System UI/compact        | normal  | project-context loading/empty/selection                                   |
| `VP-14` | 390×844  | dark/Aurora    | SUIT/default             | reduced | ready transition and first shell frame                                    |
| `VP-15` | 1440×900 | light/Sage     | Pretendard/default       | normal  | owner without `storage:manage`: team admin visible, storage manage absent |
| `VP-16` | 1440×900 | dark/Ember     | Pretendard/default       | normal  | `storage:manage` without owner: storage manage visible, team admin absent |
| `VP-17` | 834×1112 | light/Rose     | System UI/comfortable    | reduced | direct protected route forbidden                                          |
| `VP-18` | 390×844  | dark/Midnight  | Noto Sans KR/compact     | reduced | setup-session expiry and safe resume guidance                             |

The sentinel matrix covers every supported theme at least once, all fonts,
all scales, both motion preferences, and all three review bands. In addition,
an automated style/overflow sweep must cover the full legal
mode/theme × font × scale set. Accepted dynamic differences include names,
paths, timestamps, counts, repository resources, and safe correlation
references; they still must preserve slot geometry and overflow.

Parity is judged in this order:

1. component identity and selector presence;
2. required slot presence and reading order;
3. typography and action hierarchy;
4. surface, border, radius, elevation, focus, and intent grammar;
5. density, wrapping, clipping, scrolling, and first-viewport usability;
6. motion/reduced-motion behavior;
7. pixel similarity after dynamic slots are excluded.

No row is currently complete because target/current captures and a capture
harness are absent.

## Exact Likely Implementation Files

These are routing targets for later bounded slices, not authorized edits in
this review.

### Slice 5B — serial startup/readiness

- `apps/web/react/src/App.tsx`
- `apps/web/react/src/application/resources/bootstrap-status-resource.ts`
- `apps/web/react/src/application/queries/use-bootstrap-status-query.ts`
- `apps/web/react/src/application/queries/use-session-query.ts`
- `apps/web/react/src/features/onboarding/bootstrap-route-state.ts`
- `apps/web/react/src/features/onboarding/BootstrapRouter.tsx`
- `apps/web/react/src/pages/onboarding/WelcomeShell.tsx`
- `apps/web/react/src/pages/onboarding/SetupRecoveryState.tsx`
- `apps/web/react/src/pages/onboarding/onboarding.module.css`

This slice must not also extract provider forms or edit `AppFrame`, shared kit,
global query-client construction, Display System tokens, or generated mirrors.

### Slice 5C — setup presentation and workflows

- `apps/web/react/src/pages/onboarding/SetupWizard.tsx`
- `apps/web/react/src/pages/onboarding/SetupStepper.tsx`
- `apps/web/react/src/pages/onboarding/SetupUnlockForm.tsx`
- `apps/web/react/src/pages/onboarding/SchemaReviewPanel.tsx`
- `apps/web/react/src/pages/onboarding/TeamProjectForm.tsx`
- `apps/web/react/src/pages/onboarding/InvitationMemberList.tsx`
- `apps/web/react/src/pages/onboarding/SetupReview.tsx`
- `apps/web/react/src/application/workflows/bootstrap-setup.ts`
- `apps/web/react/src/features/storage/ui/StorageProviderChoice.tsx`
- `apps/web/react/src/features/storage/ui/CredentialConnectionForm.tsx`
- `apps/web/react/src/features/storage/ui/storage-fields.module.css`
- current Preset storage components that consume the extracted presentation
  boundary

`StoragePanel.tsx`, `storage-store.ts`, and `save-storage-settings.ts` require a
separate authenticated-management migration. Do not route bootstrap through
them temporarily.

### Slice 5D — capability projection and authenticated storage split

- `apps/web/react/src/features/authorization/authorized-context.ts`
- `apps/web/react/src/pages/preset/preset-view-model.ts`
- `apps/web/react/src/pages/preset/preset-slot-content.tsx`
- `apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx`
- `apps/web/react/src/pages/preset/store/storage-store.ts`
- `apps/web/react/src/application/resources/storage-status-resource.ts`
- `apps/web/react/src/application/queries/use-storage-status-query.ts`
- `apps/web/react/src/application/workflows/save-storage-settings.ts`
- `apps/web/react/src/application/queries/use-project-workspace-query.ts`
- `apps/web/react/src/application/queries/use-revision-poller.ts`
- RSC consumers that currently mount before complete authorized readiness

This slice must use one coordinated Admin storage facade. It must not equate
owner with `storage:manage`.

## Exact Likely Tests And Evidence

### Contract tests that fit current tooling

- `e2e/tests/onboarding/bootstrap-route-state.test.ts`: pure route reducer
  coverage for every route-matrix row, refresh/resume, response loss, and
  server-projection precedence;
- `e2e/tests/onboarding/authorized-query-readiness.test.ts`: pure readiness
  predicates for workspace, revision, RSC, redacted health, storage management,
  and team administration;
- `e2e/tests/onboarding/secret-redaction.test.ts`: DTO/workflow serialization
  assertions proving secrets are absent from safe status, errors, query keys,
  persisted state, and review projections;
- Admin controller/application tests for the exact bootstrap/status/setup
  contracts before Web imports them.

### UI evidence requiring a selected Playwright harness slice

- `e2e/ui/onboarding-routing.spec.ts`
- `e2e/ui/onboarding-accessibility.spec.ts`
- `e2e/ui/onboarding-capabilities.spec.ts`
- `e2e/ui/onboarding-responsive-theme.spec.ts`
- `e2e/ui/onboarding-visual.spec.ts`

The Web package currently has no test script or DOM/component-test
dependencies, and `e2e/ui` has no Playwright configuration or dependency.
Adding that infrastructure may require package/root changes and is not hidden
inside a feature patch. Until the test owner selects it, visual captures,
keyboard automation, focus containment, axe-style checks, and screenshot
baselines remain blocked.

Required later assertions include:

- Welcome `시작하기`, status-first fetch ordering, and no `/auth/users` in
  session mode;
- refresh/resume at every server-projected setup step;
- secret fields empty on initial render, after request settlement, route
  change, expiry, error, success, logout, and remount;
- no protected storage request for observer/member/owner without
  `storage:manage`;
- owner-only team administration and storage-admin-only storage management,
  including principals holding only one of those authorities;
- workspace/RSC/revision requests absent before complete authorized context;
- generic invitation failure and no user enumeration;
- field-linked errors, live announcements, deterministic focus movement,
  keyboard-only completion, 200% zoom, and reduced motion;
- every `VP-*` row with dynamic values separated from visual drift.

## Stop Conditions

Stop Phase 5 code or visual work if any of the following is true:

1. bootstrap/status, setup-progress, completion, session capability, or bounded
   error DTOs are not frozen;
2. browser state, URL state, Zustand, or a completed-step array would become
   the durable source of setup progress;
3. a credential, bootstrap token, recovery value, or invitation code is
   returned to a form, retained after request settlement, placed in a query
   key/store/URL, or included in a capture;
4. team `owner`, member, observer, or route visibility is used to infer
   `storage:manage`;
5. a storage management component mounts or fetches before a server-projected
   `storage:manage` permission;
6. a setup flow coordinates Team and Workspace browser calls or reuses
   project-scoped save/refresh effects before a project exists;
7. workspace, revision, dashboard storage, or RSC requests can run before the
   required authenticated membership/team/project context;
8. refresh or completion response loss cannot resume from server state with the
   same operation and stable IDs;
9. repeated literal palette, typography, spacing, radius, elevation, focus, or
   motion values create a second design foundation;
10. a global token, shared kit, shared settings stylesheet, query-client,
    top-level route map, generated mirror, root config, or test dependency needs
    an unassigned serial owner;
11. component identity, required slots, selector coverage, sensitive-field
    preflight, or target/current capture boundaries are missing;
12. accessibility needs are deferred behind visual polish;
13. visual scoring treats live names, paths, counts, timestamps, or repository
    data as exact target content;
14. the work requires unrelated `AppFrame`, Sidebar, dashboard, page, or
    product workflow redesign.

## Exit Gate

Phase 5A design readiness is accepted only when the coordinator:

1. reviews and locks the brief, authority matrix, route/state matrix,
   query-readiness matrix, component contracts, token map, selector map, and
   visual matrix;
2. receives frozen Phase 4 Web-facing DTOs that resolve `P5-G01` through
   `P5-G04`;
3. assigns serial ownership for `App.tsx`, query keys, shared styles/tokens, and
   visual baselines;
4. selects the Web/UI test harness owner or explicitly records it as a blocking
   delivery dependency;
5. confirms the current secret-lifetime model will be removed rather than
   adapted;
6. materializes target/current capture pairs only after selectors and safe data
   state exist.

Until then, the safe output is this review packet and a coordinator design
fan-in. No React visual-completion claim is supportable.

## Validation Performed

Read-only checks confirmed:

- the target document was absent before this write;
- current React has no bootstrap/setup/capability startup implementation;
- current React TS/TSX has no `data-component` or `data-slot` coverage;
- raw verified storage secrets remain in the current Zustand store;
- reduced-motion CSS remains limited to the RSC spinner;
- the Web package has no component-test script and `e2e/ui` has no Playwright
  harness;
- canonical Display System CSS and generated mirrors match, as does shared
  `kit.css` and its generated mirror.

No product typecheck, test, lint, build, browser, server, or generated-bundle
command was run because this lane is documentation-only and explicitly forbids
runtime/browser work.
