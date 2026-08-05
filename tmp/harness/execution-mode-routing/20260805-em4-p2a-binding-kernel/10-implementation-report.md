# EM4-P2-A Dormant Binding Kernel Implementation Report

## Status

`RETURNED-SUPERSEDED-BY-REMEDIATION`

The first independent implementation review returned this version for the blockers in
`20-independent-implementation-review.md` and `21-independent-blocker-adjudication.md`.
The implementation and validation counts below describe the pre-return submission. The
corrected contract and newer evidence are recorded in `30-remediation-report.md`; this
report is retained as review history and must not be used as the current acceptance claim.

This slice implements the private P2-A seed and lifetime kernel on base `ad8ced6`. It does
not authorize or implement P2-B production integration. The opening caller still ignores
the observer return, and no submission, continuation, cancellation, approval,
coordination, terminal, transport, public, Runtime-session, or React flow calls the
registry.

## Implemented Boundary

- Added the private outbound binding port and immutable seed/lifecycle contracts at
  `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`.
- Added the bounded in-memory atomic registry and focused tests under
  `adapters/outbound/memory/`.
- Changed the existing P1 readiness observer to return a sanitized, copied, deeply frozen
  seed or `undefined`. The disabled observer returns `undefined`.
- Added one Nest-default singleton token/provider. No production provider injects it.
- Kept package exports, barrels, domain, public/read-model types, Runtime, Conversation,
  inbound transports, RSC, React, and governance boundary configuration unchanged.

The seed retains only mode, Runtime policy version, canonical workstreams, exact
capability requests and decision, workspace status enum, bounded Runtime budget,
value-free evidence refs, and the complete zero-grant safety tuple. It excludes selection
source, prompt/purpose content, workspace root/path, authority, model/provider,
reasoning/workflow, tools, agent payloads, `RuntimeRouteSession`, `AbortSignal`, and mutable
Runtime envelope identity.

## Private Kernel Contract

- Candidate registration combines the sanitized seed with exact request/task correlation
  and `claimedPrincipal` (`connectionId + claimedTeamId + claimedUserId`).
- The lease uses an opaque process-local object-identity handle. Its handle, initial
  revision, and close method are non-enumerable; `JSON.stringify(lease) === '{}'`.
- The port exposes no record lookup or adapter test aid. Mutation results expose only the
  closed state, revision, and the minimum reservation token/expiry.
- Nested records and arrays are exact plain-data validated before copying/freezing.
  Accessors, symbols, inherited/custom prototypes, surplus keys, sparse arrays, duplicate
  refs/IDs/actions, contradictory capability-decision sets, unsafe numbers, blank
  correlation, and forbidden workspace authority material are rejected.
- Capacity is a positive safe integer capped at 4,096. The injected clock is mandatory;
  expiry is `now >= expiresAt`, lazily swept on every operation, and eviction uses immutable
  oldest insertion order.
- State transitions are revision/CAS guarded:
  `candidate -> attached -> retained -> reserved_for_continuation -> attached successor`,
  with closed `cancelled | expired | closed` terminal states.
- Reservation and consume recheck request, task, claimed principal, original orchestrator,
  optional sub-agent, coordination, reservation token, policy version, evidence, and the
  safety tuple. Terminal preserves an already established reservation. Cancel/expiry can
  win against consume; stale operations cannot revive state.
- Lease cleanup is idempotent and retryable if the injected clock throws; the local
  one-shot flag is committed only after registry cleanup returns.

## Dormancy Evidence

Source scans found the binding token only in its token declaration, the single shadow
provider, and provider tests. Registry mutation calls occur only in the focused adapter
test; production opening continues to call the observer while ignoring its private return.

Negative diff/scans showed:

- no binding vocabulary in inbound adapters, domain, or `apps/web/react`;
- no binding port export from `package.json`, `domain/prompt-run/index.ts`, the outbound
  barrel, or the module-boundary map;
- no public/transport/React/config diff from `ad8ced6`;
- no forbidden Runtime session, abort signal, authority, path, provider/model, or reasoning
  field in the private port/adapter;
- no new Agent Runtime deep import or duplicated policy catalog.

The repository does not contain the optional `chat-gateway/client` and
`chat-gateway/rsc` paths named by the preflight scan; their absence was reported by `rg`,
not treated as a match.

## Validation Results

- Focused tests: `3` files, `44` tests passed.
- Gateway typecheck: passed.
- Gateway lint: passed.
- Gateway full tests: `277` files, `874` tests passed.
- Gateway build: passed.
- Governance fitness: passed with
  `PYTHONPYCACHEPREFIX=/tmp/orca-harness-em4-p2a-pycache`.
- `git diff --check`: passed.
- Touched-file Prettier check: passed.

The first governance run failed only because host Python could not write bytecode under
`~/Library/Caches`; the required task-specific `/tmp` cache rerun passed. The package-wide
`format:check` remains red on 1,728 pre-existing files outside this slice; every touched
source/test file passes the same Prettier check.

## Stop Boundary

P2-A remains dormant. P2-B must separately add the production binding owner and perform a
fresh Runtime derivation/transition evaluation immediately before reservation consume.
This kernel does not make stored safety markers an authority and does not lengthen,
reopen, wrap, or retain a Runtime route session.
