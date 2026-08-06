# Phase 6 Web Invitation Contract

## Decision

- Run: `20260728-phase6-invitations`
- Role: Phase 6 invitation UI contract, read-only review
- Result: **the Web design contract is ready; 6B and 6C implementation are
  stopped until the Phase 6A Admin API/read-model fan-in is frozen**
- Product-source changes: none
- Authorized later lanes:
  - `6B`: public invitation entry plus session/context refresh;
  - `6C`: owner-only member and invitation administration.

The accepted Phase 5 design-readiness brief, authority matrix, token map,
accessibility rules, responsive matrix, and selector policy remain authoritative.
This packet specializes those rules for Phase 6. It does not authorize Web to
invent transport DTOs, invitation action eligibility, recovery decisions, or
authorization from the existing Team domain model.

## Evidence Reconciled

This review inspected:

- the active plan's Phase 5 and Phase 6 contracts, accepted decisions, user
  scenarios, HTTP draft, cache rules, validation ladder, and stop conditions;
- the accepted Phase 5 design-readiness audit and its accepting fan-in report;
- Phase 4C React onboarding implementation and browser review;
- current `StartupGate`, bootstrap/session queries, query client, cache
  invalidation, RSC generation, settings navigation, and workspace readiness
  behavior;
- current Team invitation domain, inbound ports, application use cases, and
  invitation read model;
- current Admin bootstrap/session HTTP contracts, capability projection, and
  safe-error behavior;
- the Display System token, theme, component-variable, shared-kit, and current
  onboarding styles;
- the repository-local Frontend Design Source and Visual Parity loop packages;
- generated personal design-agent instructions, agent metadata, MCP manifest,
  and skill manifest; and
- this run's `00-shared-evidence.md`.

### Current-source consequences

1. `StartupGate` correctly resolves bootstrap status before session and shows
   the stable `시작하기` action, but a ready unauthenticated installation always
   calls `renderDevelopmentLogin()`. In session mode that mounts
   `useAuthUsersQuery()` even though Admin intentionally returns `404` for the
   picker routes. Phase 6B must replace this fallback with an explicit
   ready-access discriminator; it must not probe `/auth/users` to discover the
   mode.
2. `AuthSessionDto` already separates team role from system permission and
   projects `team:members:manage` and `team:invitations:manage`. This is the
   correct visibility input for 6C, but the server remains the authorization
   authority.
3. Team owns `pending`, `redeeming`, `redeemed`, `revoked`, and `expired`
   invitation language, with member/observer invitation roles and
   claim/redeem/revoke/rotate/reconciliation use cases. It does not yet provide
   browser-safe code verification, one-time plaintext delivery, protected list
   routes, action eligibility, or an Admin recovery result.
4. Admin currently exposes bootstrap, opaque-session, and protected storage
   routes only. None of the Phase 6 public redemption or owner administration
   routes exists.
5. Current identity caches have nonzero stale windows:
   `bootstrap-status` 15 seconds, `auth-session` 60 seconds, and several
   personal/team reads five minutes. Phase 6 transitions therefore require
   explicit cancellation, removal/invalidation, and refetch; normal staleness
   is not an access-control strategy.
6. React Query retains mutation variables and results. Invitation codes must
   not be passed to `useMutation`, placed in a query key, or returned through a
   cached resource. Code-bearing commands use a direct, component-local
   request path.
7. Current RSC content has a separate `['rsc-slot', ...]` cache plus generation
   state. Membership/context changes must invalidate both normal query prefixes
   and active RSC projections.
8. Phase 4C browser review accepted the current `onboarding-welcome` and
   `onboarding-shell` selectors. Phase 6 preserves them and adds the accepted
   Phase 5 invitation selectors; it does not rename accepted Phase 4 selectors
   in this slice.

## Design Skill Availability And Fallback

The generated personal design manifest declares:

- remote `frontend-design`; and
- local `design-review` at
  `artifacts/skills/design/design-review/SKILL.md`.

The local `design-review` file is still absent, and neither generated manifest
entry is exposed as a callable skill in this worker runtime. This is recorded
manifest drift, not permission to skip design review.

The guaranteed fallback is present and was used:

1. repository-local Frontend Design Source for stable component anatomy,
   information slots, state, token, responsive, dynamic-data, and selector
   contracts; then
2. repository-local Visual Parity Remediation for target/current preflight,
   sensitive/dynamic masking, component/slot comparison, and bounded
   remediation.

No target/current invitation captures exist yet. Visual parity remains a later
validation gate, not source-of-truth content and not evidence that Phase 6 UI
already exists.

## API And Read-Model Freeze Required Before Web Writers

All items in this section are blocking. Equivalent naming is acceptable only
when the Admin fan-in records the exact replacement and Web consumes it from a
public Admin export rather than re-declaring it locally.

### 1. Ready-installation access discriminator

`GET /bootstrap/status` must safely distinguish the public ready branch without
probing a protected or disabled endpoint:

```ts
type ReadyAccessModeDto = 'invitation' | 'dev-picker';

type BootstrapStatusDto =
  | { readonly state: 'uninitialized' }
  | { readonly state: 'configuring'; readonly resumable: boolean }
  | {
      readonly state: 'ready';
      readonly accessMode: ReadyAccessModeDto;
    }
  | { readonly state: 'storage-error'; readonly retryable: boolean };
```

`dev-picker` remains an explicit local compatibility mode. Production/session
mode must project `accessMode: 'invitation'`. The DTO must not expose team,
member, invitation, provider, or secret information.

### 2. Invitation-code input profile

Phase 6A must freeze:

- a server-generated profile with at least 256 bits of entropy;
- the request property name;
- maximum accepted length;
- exact server normalization;
- whether case and `_`/`-` are significant;
- whether visible grouping characters are part of the code; and
- the identical public rejection contract for malformed and non-matching input.

Until then, Web performs only this safe normalization: trim surrounding
whitespace on submit and preserve every internal character, case, and
punctuation mark. Web must not uppercase, remove separators, validate existence,
or perform a lookup while the user types. The server enforces the frozen
maximum and canonicalization too.

### 3. Public redemption

Freeze:

```http
POST /auth/invitations/redeem
Cache-Control: no-store
```

```ts
interface RedeemInvitationRequestDto {
  readonly code: string;
}

interface RedeemInvitationAcceptedDto {
  readonly outcome: 'accepted';
}

interface PublicInvitationFailureDto {
  readonly code: 'invitation.redeem-failed';
  readonly retryable: true;
  readonly correlationId: string;
}
```

The accepted response confirms only that the normal session cookie was issued.
Web then refetches `GET /auth/session`; the redemption response does not need to
echo invitation, user, team, membership, or session data.

Missing, malformed, expired, revoked, rotated, redeemed, concurrent-loser, and
otherwise unusable codes must have the same public status/body class and
timing-resistant verification path. Rate limiting must not reveal whether the
submitted code was otherwise valid. Transport-wide outage may use the existing
safe unavailable shape, but no raw error, invitation status, prospective
identity, or audit detail may reach the public client.

The route must enforce the accepted Origin/CSRF policy and must set the opaque
normal session only after durable membership presence and accepted redemption.
An ambiguous/lost response is recovered by reading the normal session, never by
assuming failure or success.

### 4. Owner administration reads

Freeze dedicated browser-safe reads; the existing dashboard summary is not an
administration read model:

```http
GET /admin/teams/:teamId/members
GET /admin/teams/:teamId/invitations
```

```ts
type TeamRoleDto = 'owner' | 'member' | 'observer';
type InvitationRoleDto = 'member' | 'observer';
type InvitationStatusDto = 'pending' | 'redeeming' | 'redeemed' | 'revoked' | 'expired';

interface TeamMemberAdministrationItemDto {
  readonly userId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: TeamRoleDto;
  readonly revision: number;
  readonly allowedRoleTransitions: readonly TeamRoleDto[];
  readonly canRemove: boolean;
  readonly blockedReason?: 'sole-owner' | 'self-removal' | 'transition-in-progress' | 'policy';
}

interface TeamMembersAdministrationDto {
  readonly teamId: string;
  readonly items: readonly TeamMemberAdministrationItemDto[];
  readonly nextCursor?: string;
}

type InvitationOwnerActionDto = 'rotate' | 'revoke' | 'recover' | 'reissue';

interface TeamInvitationAdministrationItemDto {
  readonly inviteId: string;
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: InvitationRoleDto;
  readonly status: InvitationStatusDto;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly revision: number;
  readonly allowedActions: readonly InvitationOwnerActionDto[];
  readonly reconciliation?: {
    readonly state: 'in-progress' | 'stuck' | 'manual-review';
    readonly retryable: boolean;
  };
}

interface TeamInvitationsAdministrationDto {
  readonly teamId: string;
  readonly evaluatedAt: string;
  readonly items: readonly TeamInvitationAdministrationItemDto[];
  readonly nextCursor?: string;
}
```

The server projects effective expiry and every allowed action at
`evaluatedAt`. Web may format timestamps and provide an informational countdown,
but it must not derive rotate, revoke, recover, reissue, demotion, or removal
authority from local time, row counts, current role, or optimistic state.
Pagination/cursor ordering must also be frozen; the first release should use a
stable server order rather than client resorting after mutations.

### 5. Owner administration commands

Freeze the active plan routes plus the required reconciliation route:

```http
POST   /admin/teams/:teamId/invitations
POST   /admin/teams/:teamId/invitations/:inviteId/rotate
DELETE /admin/teams/:teamId/invitations/:inviteId
POST   /admin/teams/:teamId/invitations/:inviteId/recover
PATCH  /admin/teams/:teamId/members/:userId
DELETE /admin/teams/:teamId/members/:userId
```

Browser input must omit `inviteId`, code, code verifier/hash, `createdBy`,
`createdAt`, and durable transition state; those are server-owned. Freeze these
intent shapes:

```ts
interface IssueInvitationRequestDto {
  readonly prospectiveUserId: string;
  readonly displayName: string;
  readonly title?: string;
  readonly role: 'member' | 'observer';
}

interface RevisionGuardDto {
  readonly expectedRevision: number;
}

interface ChangeMemberRequestDto extends RevisionGuardDto {
  readonly role: 'owner' | 'member' | 'observer';
  readonly title?: string;
}

interface OneTimeInvitationCodeDto {
  readonly invitation: TeamInvitationAdministrationItemDto;
  readonly code: string;
}

interface InvitationRecoveryResultDto {
  readonly invitation: TeamInvitationAdministrationItemDto;
  readonly membershipChanged: boolean;
  readonly outcome: 'resolved' | 'still-reconciling' | 'manual-review';
}
```

Issue and rotate alone return `OneTimeInvitationCodeDto`, with
`Cache-Control: no-store`. List, revoke, recovery, member mutation, audit,
errors, and later reads must never return old plaintext. Revision transport for
rotate, revoke, recover, role change, and removal must be selected and tested
before Web work; a body `expectedRevision` or an `If-Match` contract is
acceptable, but Web must not guess between them.

Recovery is reconciliation, not a browser-controlled status change. It may
confirm an idempotently present membership and finish redemption, keep the row
`redeeming`, or require protected manual review. It must not reset a stuck
invitation to `pending`, issue a second session, or let Web mark it redeemed.

### 6. Authorization, errors, and headers

- Reads and commands require an authenticated membership for the route team and
  the matching `team:members:manage` or `team:invitations:manage` capability.
- Cross-team IDs fail closed.
- `401` means the current normal session must be revalidated.
- `403`/not-found direct access renders the accepted safe forbidden state and
  performs no follow-up protected fetch.
- `409` revision/phase conflict tells 6C to discard optimistic drafts and
  refetch the protected list.
- Protected owner errors may name a bounded policy reason such as
  `sole-owner`, but may not contain codes, verifiers, raw storage/provider
  output, or inaccessible identities.
- Every code-bearing response and public redemption response uses
  `Cache-Control: no-store`; security headers and exact trusted-Origin behavior
  must have controller tests.

### API lock exit gate

Admin fan-in must publish the DTOs through an explicit public Admin
read-model/inbound surface, controller tests must cover every status/action
shape, and the Web contract owner must be able to import them without
deep-importing adapters or internal application files. Only then may 6B and 6C
writers start.

## 6B — Ready Installation And Invitation Entry

### Exact branch after `시작하기`

The startup decision order is:

1. Fetch coarse bootstrap status only.
2. After status resolves, fetch the opaque session.
3. A valid session on a ready installation enters existing membership/personal
   context revalidation. It does not show Welcome or invitation entry.
4. An unauthenticated ready installation shows the accepted Welcome surface.
   Before `시작하기`, it performs no invitation, user-directory, team,
   navigation, personal-settings, storage, RSC, or workspace request.
5. After `시작하기`:
   - `accessMode: 'invitation'` renders `InvitationCodeEntry`;
   - `accessMode: 'dev-picker'` renders the explicitly labelled local
     compatibility picker.
6. `uninitialized` and `configuring` retain their Phase 4 setup branches.
7. `storage-error` retains public-safe unavailable guidance.
8. A new server projection always wins over local `started` state. A ready
   branch must never fall through to the picker because an invitation component
   is absent.

Refresh intentionally returns an unauthenticated visitor to Welcome; the code
and `started` flag are not durable browser state.

### Invitation entry state machine

| State                    | Presentation                                                        | Requests and transition                                |
| ------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------ |
| `idle`                   | Empty labelled code field, persistent help, primary action disabled | No request                                             |
| `editing`                | User input preserved only in the mounted field; no validity hint    | No request                                             |
| `local-invalid`          | Required/maximum-length error linked to field                       | Focus error summary; no request                        |
| `submitting`             | Field and primary action disabled; stable layout; polite status     | Exactly one direct POST; duplicate Enter/click ignored |
| `generic-rejected`       | One generic invalid/unavailable-code message                        | Code cleared; focus error summary; user may re-enter   |
| `transport-reconciling`  | Safe “참여 상태를 확인하는 중” status                               | Code cleared; refetch session before declaring failure |
| `transport-retry`        | Generic connection guidance, no code-status detail                  | Focus summary; user may re-enter after session check   |
| `accepted-reconciling`   | Code cleared; entry disabled                                        | Cancel/remove old identity caches, refetch session     |
| `context-loading`        | Authenticated session exists; membership/personal context resolving | Enable only authorized context reads                   |
| `project-context`        | No selected allowed project                                         | Reuse accepted authorized-project selection            |
| `ready`                  | Complete authorized context                                         | Mount workspace                                        |
| `terminal-contradiction` | Accepted safe terminal guidance                                     | No automatic redemption retry                          |

There is no separate UI for missing, expired, revoked, rotated, redeemed,
already-used, or concurrent-loser codes. The shared copy is:

> 초대 코드를 확인할 수 없습니다. 코드를 다시 입력하거나 팀 소유자에게 새 코드를 요청해
> 주세요.

The UI does not render `httpJson`'s body-derived `error.message` for public
code-dependent rejection. Network/service-unavailable copy may identify a
connection problem, but not code state.

### Sensitive input lifetime

- The field mounts empty with `autoComplete="off"` and is marked
  `data-visual-sensitive="true"`.
- The code stays only in component-local input state and the direct request
  closure. It never enters React Query query/mutation caches, Zustand,
  URL/search/hash state, local/session storage, analytics, error objects,
  selectors, logs, snapshots, or generated artifacts.
- Clear it when the request settles, the route changes, session becomes valid,
  status changes, logout occurs, the component unmounts, or a terminal/
  forbidden state wins.
- Do not restore the value after failure. Retry requires re-entry.
- Never validate a code by GET, debounce, blur, or partial prefix.
- Never announce or include the submitted code in error/status text.

### Ambiguous response recovery

If the POST is aborted, loses its response, or returns an outcome that could
follow a completed server mutation:

1. clear the field;
2. refetch `auth-session` with `staleTime` bypassed;
3. if a valid session and matching membership projection exist, continue as
   success;
4. otherwise show generic retry guidance and require code re-entry.

Do not automatically resend the code. This prevents a successfully redeemed
invitation from being represented as failure merely because the response was
lost.

## 6C — Owner Member And Invitation Administration

### Entry and capability states

The first implementation adds a product-local **팀 관리** category to the
existing settings surface. It is visible only when the current authenticated
session projects `team:members:manage` or `team:invitations:manage` for the
active team.

| Principal/state                                      | UI and fetch behavior                                                                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Owner with both team capabilities                    | Member and invitation sections mount and fetch                                                             |
| Only `team:members:manage`                           | Member section only; no invitation request                                                                 |
| Only `team:invitations:manage`                       | Invitation section only; no member request                                                                 |
| `storage:manage` without team capability             | Team-management category absent; no team-admin request                                                     |
| Member/observer                                      | Category absent; no team-admin request                                                                     |
| Capability pending                                   | Stable loading placeholder; no protected request until team scope and capability resolve                   |
| Direct/stale internal category after capability loss | Safe forbidden state, protected queries cancelled/removed, focus safe heading                              |
| Session expired                                      | Close one-time code display, clear sensitive state, refetch session, route to public startup               |
| Active team changes                                  | Close dialogs, clear code/drafts, cancel old-team requests, then check new-team capability before fetching |

UI visibility remains a projection. Every handler rechecks the server
capability and route-team scope.

### Member administration states

- `loading`: preserve section geometry and announce the protected read.
- `error-retryable`: bounded safe message plus retry.
- `forbidden`: safe forbidden presentation; do not keep stale member rows.
- `empty`: explicit empty state, although a ready team normally has at least
  one owner.
- `populated`: rows show display name, optional title, role, and only
  server-projected actions.
- `editing-role`: one row owns an accessible role control; allowed choices come
  from `allowedRoleTransitions`.
- `saving`: lock only the affected row and duplicate action; announce pending.
- `conflict`: discard the row draft, refetch, and explain that membership
  changed elsewhere.
- `remove-confirmation`: name the destructive effect, require explicit confirm,
  and return focus to the invoking row on cancel.
- `policy-blocked`: show localized text for the bounded server reason. Never
  infer sole-owner safety by counting rows.
- `success`: announce the safe change, then invalidate membership/context
  projections.

Owner is a valid membership role but not a valid invitation role. The issue
form offers only member and observer. Demoting/removing a sole owner, unsafe
self-removal, and cross-team mutation must remain server-blocked even if stale
UI renders an action.

### Invitation administration states

- `loading`, `error-retryable`, `forbidden`, `empty`, and `populated` follow the
  same stable-section behavior as members.
- `issuing`: form accepts prospective user ID, display name, optional title,
  and member/observer role; one request is active.
- `issued-once`: safe invitation row is refreshed and the new plaintext code is
  shown exactly once in the sensitive display contract below.
- `pending`: show effective expiry and only projected rotate/revoke actions.
- `redeeming`: show “참여 처리 확인 중”; rotate is absent. Revoke or recover
  appears only when projected.
- `stuck`: show protected recovery guidance and a reconcile action only when
  `allowedActions` contains `recover`.
- `redeemed`: read-only historical state; no old code or rotate action.
- `revoked`: read-only historical state. A projected `reissue` opens a new
  issue intent; it does not reactivate the old invitation.
- `expired`: read-only historical state. Reissue creates a new invitation and
  code; rotate does not revive the expired record.
- `rotating`: confirmation states that the old code becomes unusable
  immediately; wait for server success before changing the row.
- `revoking`: destructive confirmation; wait for server success and keep the
  row as revoked history.
- `recovering`: run idempotent server reconciliation; do not optimistically
  choose pending/redeemed/revoked.
- `manual-review`: show bounded correlation/escalation guidance without secret
  or provider detail.
- `conflict`: discard local row state and refetch the invitation list.

All list rows protect long names, IDs, titles, timestamps, and localized status
copy through wrapping/truncation plus an accessible full-text path. Dynamic
values are not visual-parity targets.

## One-Time Invitation Code Display

Issue and successful rotation may open `OneTimeInvitationCodeDisplay`.

1. The component receives the plaintext directly from the uncached command
   promise and stores it only in mounted component state.
2. It clearly states that the code cannot be retrieved after dismissal.
3. The code is selectable and may be copied only after an explicit user action.
   Never copy automatically.
4. Copy feedback announces “초대 코드를 복사했습니다” without repeating the
   value in a live region.
5. Dismiss requires an explicit “보관했습니다” action. Closing by Escape or a
   surrounding dialog action requires a warning that dismissal is permanent.
6. On dismiss, unmount, team switch, capability loss, session loss, route
   change, or logout, overwrite the component state with an empty string before
   closing.
7. Refresh and Back do not restore the code. If it was lost, a still-pending
   invitation must be explicitly rotated; revoked/expired records require a
   new issue according to server-projected actions.
8. The code never enters a query cache, mutation cache, general toast, URL,
   selector attribute, persistence, audit, screenshot, DOM fixture, or generated
   report.
9. The sensitive value is not placed in an `aria-live` region. Screen-reader
   users can navigate to the explicitly labelled code value while the display
   is open.
10. The component uses `data-visual-sensitive="true"`. Capture preflight must
    prove the code slot is empty or the component is absent; pixel masking alone
    is not sufficient acceptance.

## Query And Cache Contract

### New keys

Freeze these Web query prefixes:

```ts
['team-members', teamId][('team-invitations', teamId)];
```

Cursor pages extend the key after `teamId`. Every mutation invalidates the
team-scoped prefix, not one current cursor page. No key contains invitation
code, invitee name, user name, or raw request text.

### Redemption refresh order

On accepted or ambiguously accepted redemption:

1. cancel any in-flight unauthenticated/dev-picker and old identity-dependent
   queries;
2. clear the component code;
3. remove `auth-users` and old identity-scoped cached data;
4. invalidate and immediately refetch `auth-session`;
5. only after an authenticated session is proven, invalidate/refetch as enabled:
   - `bootstrap-status`;
   - `personal-settings`;
   - `team-navigation`;
   - `team-dashboard-summary`;
   - `work-area-catalog`;
   - `team-members`;
   - `team-invitations`;
   - `project-workspace`;
   - `storage-status`; and
   - `workspace-revision`;
6. remove stale `['rsc-slot', ...]` data and increment the relevant/global RSC
   generation before mounting authenticated slots;
7. enable workspace queries only after session, membership, allowed team, and
   allowed project context are all valid.

Do not rely on current 15-second, 60-second, or five-minute stale windows. Do
not call `queryClient.clear()` during successful redemption because that can
erase the newly resolved status/session ordering; remove/invalidate the named
prefixes deliberately.

### Owner mutation invalidation

| Mutation                               | Required invalidation after safe server success                                                                                                                                              |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| issue, rotate, revoke                  | `team-invitations` for the route team                                                                                                                                                        |
| recover with no membership change      | `team-invitations`                                                                                                                                                                           |
| recover with `membershipChanged: true` | invitation list plus the full membership/context set below                                                                                                                                   |
| role/title change or member removal    | `auth-session`, `personal-settings`, `team-navigation`, `team-dashboard-summary`, `work-area-catalog`, `team-members`, `project-workspace`, `workspace-revision`, and active RSC projections |

If the current actor edits or removes its own authority, refetch
`auth-session` before rendering success controls. A lost capability immediately
closes team administration and clears code/drafts. `409` invalidates/refetches
the affected list without optimistic success. `401` follows session-expiry
handling; `403` removes protected list data before rendering forbidden.

## Accessibility And Generic Failure Contract

- Each invitation/startup route has one `main` landmark and one visible `h1`.
- Settings keeps its existing dialog/board landmark contract; each member and
  invitation section has a labelled heading.
- Every field has a persistent `<label>` and stable help/error IDs through
  `aria-describedby`; invalid inputs use `aria-invalid="true"`.
- Error summaries use `role="alert"`, `tabIndex={-1}`, receive focus after
  failed submit, and link to local fields where applicable.
- Pending and successful non-secret results use `role="status"` and
  `aria-live="polite"`. Never announce a plaintext code, inaccessible identity,
  or raw server error.
- Successful startup transition focuses the next route `h1`. Member/invitation
  row mutation returns focus to the row action or updated row heading.
- Confirmations use a real accessible dialog, have an initial non-destructive
  focus target for destructive actions, trap focus, restore focus on close, and
  support Escape except while a non-cancellable server commit is active.
- Tables/lists preserve a meaningful reading order at narrow widths; status and
  actions remain associated with their row. Do not use clickable `div` rows.
- Native buttons, inputs, selects, and dialogs are preferred. Icon-only actions
  require accessible names; status never relies on color or icon alone.
- Pointer targets are at least 44px at narrow widths. Keyboard order follows
  visual order, and every action works without pointer input.
- The flow remains usable at 200% zoom and with long Korean/English names,
  titles, statuses, and timestamps.
- Reduced motion never delays focus, request dispatch, status, or error
  visibility.

Public code-dependent failures always use the same copy, summary location,
focus target, action availability, and semantic severity. UI timing must not
intentionally vary by server-reported invitation lifecycle.

## Display System, Theme, Responsive, And Motion Contract

### Token use

Use existing semantic roles only:

- canvas/surfaces: `--bg`, `--bg-elev-1`, `--bg-elev-2`, `--bg-subtle`,
  `--bg-inset`, `--bg-overlay`;
- text: `--fg-strong`, `--fg`, `--fg-muted`, `--fg-subtle`,
  `--fg-disabled`, `--fg-on-primary`;
- action/selection: `--primary`, `--primary-hover`, `--primary-press`,
  `--primary-soft`, `--primary-soft-fg`;
- border/focus: `--border`, `--border-strong`, `--border-focus`, and the global
  `:focus-visible` contract;
- intent: `--success[-soft]`, `--warn[-soft]`, `--danger[-soft]`,
  `--info[-soft]`;
- type: semantic `--text-*`, `--fw-*`, `--lh-*`, `--tracking-*`, and
  `--font-mono` for the one-time code only;
- layout: `--space-2` through `--space-10`, `--radius-*`, and `--shadow-*`;
- motion: `--dur-*` and `--ease`.

No Phase 6 lane may add a feature palette, type/spacing/radius/elevation scale,
literal focus treatment, provider/status color, or global token. A real shared
gap stops the lane for serial Display System ownership.

### Responsive review

Required baseline bands remain:

| Band         | Viewport     | Phase 6 requirement                                                                                                              |
| ------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| narrow       | `390 × 844`  | one-column entry; administration rows become labelled stacked records; full-width primary action; no horizontal page/form scroll |
| intermediate | `834 × 1112` | one readable content column or compact two-region settings layout; wrapped metadata/actions; no overlap                          |
| desktop      | `1440 × 900` | bounded entry width; member/invitation sections may use table-like columns with readable line length                             |

Also inspect `520`, `760`, `761`, `900`, `901`, `1099`, `1280`, and `1281` CSS
pixels because current shared layout changes at those boundaries. The 6C
content must respond to its settings-panel/container width, not assume that
desktop viewport means wide modal content.

### Theme, font, and motion

- Review light Midnight, Ivory, Sage, and Rose.
- Review dark Midnight, Aurora, Ember, and Cobalt.
- Sweep Pretendard, SUIT, Noto Sans KR, and System UI across compact, default,
  and comfortable scales.
- Check focus, disabled controls, soft intent surfaces, code fragments,
  confirmations, sticky/overflow actions, and long-row contrast in every legal
  combination.
- Under `prefers-reduced-motion: reduce`, remove transforms, smooth scrolling,
  spinner rotation, automatic progress motion, and animated focus movement.
  Show a static pending indicator. The current Phase 4 CSS's slower rotating
  spinner is not the Phase 6 reduced-motion target.

## Stable Selector Contract

Preserve current accepted Phase 4 selectors and add these Phase 6 identities:

| `data-component`                 | Required `data-slot` values                                                                                                      |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `invitation-code-entry`          | `heading`, `code-field`, `field-help`, `error-summary`, `primary-action`, `status`                                               |
| `team-administration`            | `heading`, `member-section`, `invitation-section`, `status`, `forbidden-state`                                                   |
| `member-administration`          | `heading`, `member-list`, `member-row`, `empty-state`, `retry-action`, `status`                                                  |
| `member-role-editor`             | `role-field`, `title-field`, `save-action`, `cancel-action`, `error-summary`, `status`                                           |
| `invitation-administration`      | `heading`, `issue-action`, `invitation-list`, `invitation-row`, `empty-state`, `retry-action`, `status`                          |
| `invitation-issue-form`          | `user-id-field`, `display-name-field`, `title-field`, `role-field`, `error-summary`, `primary-action`, `cancel-action`, `status` |
| `one-time-invitation-code`       | `heading`, `warning`, `code-value`, `copy-action`, `dismiss-action`, `status`                                                    |
| `invitation-action-confirmation` | `heading`, `description`, `confirm-action`, `cancel-action`, `status`                                                            |
| `invitation-recovery-state`      | `severity`, `description`, `recover-action`, `refresh-action`, `correlation-reference`, `status`                                 |
| `forbidden-state`                | `heading`, `description`, `return-action`                                                                                        |

Use closed non-sensitive state attributes:

```text
data-state="idle|loading|empty|pending|success|retryable-error|terminal-error|forbidden"
```

Row lifecycle may use only the closed invitation status enum. Never place code,
hash, verifier, user/team/invitation ID, name, title, timestamp, error text,
cursor, or correlation reference in selector values. Do not generate
`data-slot` from row identity. Sensitive input/display wrappers use
`data-visual-sensitive="true"`.

Visual review declares names, IDs, titles, timestamps, counts, and safe
correlation references as dynamic slots while still testing wrapping and
overflow. A capture containing a non-empty code is invalid, not maskable.

## Non-Overlapping Web Writer Scopes

The Admin public DTO/export lock and any shared query-client/session helper
change are a serial precursor. After that lock, 6B and 6C may run concurrently
only in these scopes.

### 6B exclusive files

- `apps/web/react/src/features/onboarding/StartupGate.tsx`
- `apps/web/react/src/features/onboarding/InvitationCodeEntry.tsx`
- `apps/web/react/src/features/onboarding/invitation-code-entry.module.css`
- `apps/web/react/src/features/onboarding/startup-gate.module.css`
- `apps/web/react/src/application/queries/use-bootstrap-query.ts`
- `apps/web/react/src/application/workflows/redeem-invitation.ts`
- 6B-focused tests/evidence explicitly assigned by the coordinator

6B must not edit `App.tsx`, settings/preset files, team-administration files,
global query-client construction, shared kit/app styles, Display System tokens,
generated design-system mirrors, root config, or lockfiles.

### 6C exclusive files

- `apps/web/react/src/application/resources/team-members-administration-resource.ts`
- `apps/web/react/src/application/resources/team-invitations-administration-resource.ts`
- `apps/web/react/src/application/queries/use-team-administration-query.ts`
- `apps/web/react/src/application/workflows/manage-team-members.ts`
- `apps/web/react/src/application/workflows/manage-team-invitations.ts`
- `apps/web/react/src/features/team-administration/**`
- `apps/web/react/src/pages/preset/panels/team/**`
- `apps/web/react/src/pages/preset/preset-view-model.ts`
- `apps/web/react/src/pages/preset/preset-slot-content.tsx`
- 6C-focused tests/evidence explicitly assigned by the coordinator

6C must not edit `StartupGate`, onboarding CSS/components, bootstrap queries,
`App.tsx`, `use-session-query.ts`, global query-client construction, storage
management, shared kit/app styles, Display System tokens, generated mirrors,
root config, or lockfiles.

### Serial integration ownership

The coordinator assigns one serial owner for any required change to:

- `apps/web/react/src/App.tsx`;
- `apps/web/react/src/application/queries/use-session-query.ts`;
- a shared identity/cache invalidation helper consumed by both lanes;
- `apps/web/react/src/lib/react-query/query-client.ts`;
- global/shared styles or Display System sources;
- route maps, capture registries, baselines, test dependencies, root config, or
  lockfiles.

If either writer discovers it needs one of those files, it stops and returns a
bounded integration request. It does not expand its scope.

## Explicit Web Stop Conditions

Stop 6B/6C implementation and return to contract fan-in when:

1. any API/read-model item above is absent, draft, or implemented only in an
   adapter/internal file;
2. ready startup mode cannot be selected without probing `/auth/users`;
3. code format/normalization or public failure equivalence is not frozen;
4. public errors distinguish malformed, missing, expired, revoked, rotated,
   redeemed, or concurrent-loser codes;
5. redemption can report success before durable membership and session issue,
   or an ambiguous response cannot be reconciled by session read;
6. code plaintext would enter React Query query/mutation state, Zustand, a URL,
   persistence, logs, analytics, selectors, fixtures, captures, or generated
   artifacts;
7. list/issue/rotation can return old plaintext or omit the
   `Cache-Control: no-store` header;
8. Web would infer expiry, owner safety, action eligibility, recovery outcome,
   team scope, or capability from client state;
9. member removal/demotion lacks a server-enforced sole-owner/revision policy;
10. recovery can reset/mark invitation state from the browser or issue duplicate
    membership/session effects;
11. a non-owner or `storage:manage`-only principal can mount or fetch team
    administration;
12. direct/stale access performs a protected fetch before capability and active
    team are resolved;
13. identity/membership changes can remain behind current stale windows or old
    RSC projections;
14. stable component/slot selectors, sensitive preflight, field-linked errors,
    focus restoration, keyboard flow, or reduced-motion behavior are absent;
15. a repeated literal style or global token/shared-style change is needed
    without serial Display System ownership;
16. 6B and 6C require the same Web file, or either lane needs an unassigned
    shared/root/config/lockfile change;
17. current dirty changes overlap a target file and cannot be preserved;
18. visual scoring begins without target/current state, selector identity,
    dynamic-slot declaration, and empty-sensitive-value preflight; or
19. the work expands into password, email delivery, OIDC, Passkey, external
    identity linking, or unrelated AppFrame/page redesign.

The missing generated `design-review` skill is not itself a stop because the
guaranteed local fallback exists. A visual-completion claim is stopped until
the fallback parity workflow has valid target/current evidence.

## Validation Required Of Later Writers

Minimum Web validation:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run lint
npm --prefix apps/web/react run format:check
npm --prefix apps/web/react run build
```

The integrated Phase 6 slice also runs the selected Admin/Team tests and
`npm --prefix e2e run test:p0`. UI evidence must cover:

- the exact ready `시작하기` branch with no `/auth/users` request in invitation
  mode;
- generic public failure across all unusable-code server fixtures;
- response-loss session reconciliation and no automatic resubmit;
- owner, member, observer, storage-admin-only, and dual-authority projections;
- issue/display-once/dismiss, rotate, revoke, expiry/reissue, stuck recovery,
  conflict, session loss, capability loss, and active-team switch;
- code absence from query/mutation caches, persistence, URL, logs, selectors,
  snapshots, and captures;
- query/RSC invalidation ordering and pre-ready workspace request suppression;
- keyboard, focus, live-region, 200% zoom, reduced-motion, responsive, theme,
  font, and type-scale matrices; and
- Visual Parity target/current pairs with dynamic content separated from actual
  component drift.

## Review Exit

This report freezes the Web-facing interaction and design boundary, not the
server implementation. The next valid action is Team/Admin Phase 6A fan-in that
publishes and tests the exact public/protected DTOs above. After that fan-in,
the coordinator may dispatch the non-overlapping 6B and 6C Web lanes; until
then, Web must not simulate invitation behavior.
