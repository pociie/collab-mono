# Agent Runtime strict-parity implementation report

## Packet identity

- `task_id`: `task_b9f28cf95214`
- `dispatch_id`: `ctx_c3d5948507ff`
- `decision_authority`:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/93-public-contract-decision-record.md`
- `implementation_posture`: strict parity only
- `development_relaxation_allowlist`: `[]`
- `a4_status`: excluded from this wave
- `g2_status`: deferred pending independent validation

## Changed paths

- `apps/components/core-domain/agent-runtime/domain/decision-gate/runtime-enforcement-posture.ts`
- `apps/components/core-domain/agent-runtime/domain/decision-gate/index.ts`
- `apps/components/core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`
- `apps/components/core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts`
- `apps/components/core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts`
- `apps/components/core-domain/agent-runtime/composition/runtime-execution-preparation.ts`
- `apps/components/core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/50-agent-runtime-strict-parity-implementation-report.md`

The authorized
`domain/execution-configuration/configuration-policies.ts` path did not require
a change because execution compatibility and A4 approval settlement are
excluded. The already-dirty
`test/chat-runtime-context.test.ts` path was exercised but not edited.

## Implemented contract

`RuntimeExecutionPreparationInput` now accepts optional
`RuntimeAccessPreparationInput`. `RuntimeExecutionPreparation` always returns
an owner-built `RuntimeAccessPreparationSnapshot` containing the validated
posture, complete effective tool policy, resolved filesystem sandbox,
policy-evaluation evidence, and an effective blocking guardrail only when one
exists.

Omitted input is materialized as enforced production posture. Explicit
enforced posture accepts only the named local, test, or production
environments. Local or test `development_open` requires exact activation
material, a live activation interval, a canonical workspace root matching the
request root, and inclusion of that root in the activation's approved-root
set. Unknown mode, malformed material, production-open posture, not-yet-live
or expired activation, rootless activation, root mismatch, and an unapproved
root fail closed with fixed value-free runtime-posture errors.

Runtime-access preflight runs before context assembly or other preparation
work. The owner resolves the sandbox from the existing request tool policy and
canonical roots, then clones the evaluated policy and sandbox into the result.
Guardrail settlement records evaluated and effective decisions without
changing them; a block remains a block, a warning retains the current
allow-with-warning meaning, and existing blocking guardrail material remains
the effective blocker.

The first development relaxation allowlist is exactly empty. A valid local or
test development-open request changes no tool, sandbox, grant, hook, provider,
MCP, host, or blocking behavior. It adds only the validated development posture
and stable policy-evaluation evidence. No synthetic approval is constructed or
present, and absent effective blocking material is omitted rather than encoded
as an undefined property.

## Compatibility evidence

- Existing callers may omit `runtimeAccess`; omission produces strict enforced
  behavior.
- Existing request tool-policy values and list members are preserved in an
  owner-owned snapshot.
- Existing sandbox resolution remains the single source of canonical sandbox
  behavior.
- Existing guardrails, trace projection, result ordering, and blocking
  behavior remain unchanged.
- The current chat-runtime-context preparation suite passed without modifying
  its shared-worktree test file.
- No adapter, provider, Chat Gateway, Conversation, export map, dependency,
  boundary map, capability, socket, MCP, tool, credential, Track B, or P1-P4
  path was edited.

## Validation

All commands ran from the repository root under the installed toolchain.

1. `npm --prefix apps/components/core-domain/agent-runtime test -- test/prepare-runtime-execution-materials.test.ts test/chat-runtime-context.test.ts`
   - PASS: 2 files, 94 tests.
2. `npm --prefix apps/components/core-domain/agent-runtime run typecheck`
   - PASS.
3. `npm --prefix apps/components/core-domain/agent-runtime run build`
   - PASS.
4. `npm run fitness`
   - PASS: governance fitness, strict module documentation, plugin runtime
     contract, and the repository fitness entrypoint.
5. `git diff --check` over the authorized tracked implementation paths
   - PASS.

Focused regressions cover omitted enforced ownership, local and test
development-open strict parity, preserved hard blocking, absent synthetic
approval, and fail-closed unknown, malformed, production-open, expired,
rootless, and root-mismatch inputs. The fail-closed runner tests also prove
that invalid runtime-access material stops before context assembly.

## Scope and residual risks

The diff is confined to the Agent Runtime posture contract, its internal
preparation owner/composition, focused tests, and this report. Existing A1-A3
work in the dirty shared worktree was preserved.

Execution compatibility, authority-grade workspace-write evidence, immutable
A4 configuration/approval material, Gateway pass-through, Conversation
composition, and every later grant-backed final edge remain separate,
serialized work. This slice does not activate development-open behavior and
does not independently pass G2; independent validation is still required.
