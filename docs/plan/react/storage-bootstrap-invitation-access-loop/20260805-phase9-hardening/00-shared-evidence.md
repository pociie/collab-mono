# Phase 9 Hardening Shared Evidence

## Entry Gate

Phases 0–8 are accepted. Phase 8's external Notion profile remains dormant and
must not be enabled during Phase 9. Existing fail-closed Dapr/Provenance paths
are residuals, not authorization bypasses.

## Parallel Audit Wave

Three read-only validators run concurrently with disjoint report ownership:

| Lane | Scope                                                                                                                                                | Report                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| A    | bootstrap/session/configuration/invitation/permission restart durability and claim/redemption concurrency                                            | `10-durability-concurrency.md` |
| B    | direct HTTP/RSC/socket/gRPC authorization, audit redaction, storage outage/recovery, non-enumeration                                                 | `20-security-recovery.md`      |
| C    | React welcome/setup/invitation/admin/forbidden/recovery UX, Display System tokens, selectors, responsive/theme/font/keyboard/reduced-motion evidence | `30-web-delivery.md`           |

Validators may inspect and execute non-mutating tests but may edit only their
assigned report. They must distinguish missing proof from a source defect and
must return `ACCEPT`, `ACCEPT_WITH_RESIDUAL`, or `REJECT` with exact file/line
evidence. No worker may change shared source, fixtures, manifests, active plan,
or external storage. The coordinator owns fan-in and any later correction.

## Acceptance Questions

1. Do bootstrap completion, first admin/session/storage permission,
   configuration, invitations, and protected intents survive a fresh store or
   process composition?
2. Do bootstrap claim and invitation redemption have exactly one concurrent
   winner, and do revoked/expired/reused credentials remain unusable and
   non-enumerating?
3. Are member, observer, owner, storage administrator, service, and OBO
   decisions enforced at real inbound adapters with bounded errors?
4. Does storage outage/recovery preserve identity and authorization state and
   safely invalidate/reload projections?
5. Are credentials, invitation plaintext, provider bodies/IDs, URLs, request
   IDs, and sensitive UI values absent from durable/released evidence?
6. Do all onboarding and administration states use the existing Display
   System and have current responsive, theme/font/scale, keyboard/focus, and
   reduced-motion evidence without claiming unsupported visual parity?
7. Are changed responsibilities documented and root architecture gates green?

## Stop Rules

- Report any new public-contract, root-manifest, global token, or provider
  mutation requirement instead of implementing it.
- Do not execute live Notion, Obsidian, Dapr, Provenance, or production secret
  manager operations.
- Do not accept UI visibility as server authorization.
- Do not convert explicitly unavailable paths into permissive fallbacks.

## Correction Wave

The three immutable audit reports returned `REJECT`, so source correction is
split into three concurrent, single-owner lanes. No correction writer may edit
another lane or self-approve acceptance.

| Lane | Task / dispatch                          | Exclusive source ownership                                                           | Correction report                   |
| ---- | ---------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- |
| A    | `task_95eccf1b953c` / `ctx_216717b49fff` | Admin and Team durability plus the active-plan-approved member administration facade | `40-admin-durability-correction.md` |
| B    | `task_77ea249d20a2` / `ctx_d47ea94e5cc8` | Board, Workspace, and current component-path Chat recovery/redaction                 | `50-storage-security-correction.md` |
| C    | `task_557ec9909d0a` / `ctx_168ad2d66c46` | React onboarding, administration, and Display System delivery                        | `60-web-delivery-correction.md`     |

The Root Coordinator exclusively owns the member-facade/Web DTO bridge,
cross-lane E2E, browser evidence, this shared packet, the active plan, and final
fan-in. The member facade uses the already selected `GET`, `PATCH`, and
`DELETE /admin/teams/:teamId/members...` routes; it is not an unplanned public
contract expansion. Lane B's initial task text named a stale
`apps/services/chat-gateway` path; the coordinator corrected its write scope to
`apps/components/generic-sub-domain/chat-gateway/**` before source editing.

Lane B materialized its correction first, so an independent read-only
revalidation started immediately as `task_1aa516a024a2` /
`ctx_c76b270daf88`. It owns only `71-storage-security-revalidation.md` and also
reviews the coordinator-owned non-live cross-module outage/recovery E2E case.
The Admin and Web correction lanes continue concurrently; their acceptance is
not implied by the Lane B checkpoint.

## Second Validation And Correction Loop

Lane B's first independent revalidation rejected only the coordinator-owned E2E
integration artifact. The source correction remained accepted. The coordinator
enabled the decorator compiler contract already required by the imported Board
implementation, formatted the E2E artifact, and reran its package typecheck,
focused test, and format gate before dispatching final read-only task
`task_e794472cd02d` / `ctx_18664f434b12`. That task may edit only
`75-storage-security-final-revalidation.md`.

The first Web revalidator preserved the earlier reports but rejected the
corrected lane in `73-web-delivery-revalidation.md`. Its source findings were
independent of the coordinator's browser evidence:

- the protected member cache key was not included in principal-context cleanup;
- the member role editor lacked deterministic entry/return focus and did not
  own its complete selector subtree;
- the storage spinner/form animation remained active under reduced motion;
- the Obsidian reveal control remained narrower than 44 CSS pixels;
- confirmation and setup recovery used non-canonical/misclassified states; and
- storage forms still relied on the legacy literal `stm-*` presentation scale.

Those findings are assigned to second Web-only correction task
`task_a9ab82aff0b8` / dispatch `ctx_a0fb1bd07209`. It owns
`apps/web/react/**` plus only the new `74-web-delivery-recorrection.md` report.
The immutable rejection stays visible, and a fresh reviewer must validate the
second correction before fan-in.

The second Web reviewer accepted R-04 through R-08 but found one remaining
R-01 ordering defect in `76-web-delivery-final-revalidation.md`: an ordinary
session-query refresh could publish lost Team authority and unmount the
protected subtree before its local cleanup effect ran. Final correction task
`task_cfbce54242ce` / dispatch `ctx_6c913bbb46ab` moved cleanup into the
session-query pre-publication boundary and added a real-query-path cancellation,
removal, ordering, and unrelated-cache retention test. Independent task
`task_25759eb68709` / dispatch `ctx_2f2ca15a4be9` accepted that correction with
only a routed browser-observation residual in
`78-web-cache-transition-final-revalidation.md`.

Both final Web workers produced the required reports and attempted
dispatch-scoped `worker_done`, but Orca rejected those two lifecycle messages
with `dispatch_capability_invalid`. The coordinator preserved the rejection
messages, verified the exclusive files and reports, and recorded both task
outcomes explicitly through `task-update`; this is orchestration-tooling
provenance, not a hidden product-test failure.
