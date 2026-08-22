# Instruction Execution Admission Contract

## Purpose

This provider-neutral, report-only package checks whether an instruction has
enough supplied evidence to be considered an execution candidate for one of
the six AI execution modes. It binds instruction identity, the selected mode
catalog, exact worktree and Git observations, authority, roadmap source plan,
source phase projection, canonical phase state, assignments, output,
validation, completion signals, and per-resource settlement without reading
private runtime state.

The accepted input kinds are `instruction-execution-admission/v1` and
`instruction-execution-admission/v2`; the checker emits the matching report
kind, `instruction-execution-admission-report/v1` or
`instruction-execution-admission-report/v2`. Version 1 remains compatibility
evidence. Version 2 composes an exact
orchestration capability probe and a runtime-operation-convergence v2 report so
transport acceptance, worker Task acknowledgement, `worker_done`, Dispatch
closure, terminal disposition, and resource disposition cannot be collapsed.
Both remain `report_only`, have
`authorityEffect: none`, and set `acceptedAsEvidence: false`. Structural
validity and operational verification are independent. A structurally valid
packet may still be `require_context`, `not_admitted`, or `legacy_unverified`.

Phase 40 adds an optional, backward-compatible `contextAdoption` consumer
binding to both packet versions. When present, it digest-binds the selected
projection, full and delta contexts, profile, and five distinct receipt
identities; preserves the exact framework-to-runtime instruction-layer order;
defaults tool output to untrusted data; forbids later-layer authority widening
and caching of current authority, capability, worktree, admission, or lifecycle
truth; and explicitly declines runtime-adoption effect. Its absence preserves
all existing v1 and v2 packet behavior.

## Layout

```text
instruction-execution-admission-contract/
  README.md
  schemas/instruction-execution-admission.schema.json
  fixtures/six-mode-admission-matrix.json
  examples/missing-worker-done.incident.json
  scripts/check_instruction_execution_admission.cjs
  scripts/test_check_instruction_execution_admission.cjs
```

## Admission Boundary

The checker evaluates only the JSON supplied with `--input`. It does not
discover a worktree, query a provider, inspect a transcript, accept a plan,
advance a phase, acknowledge an assignment, grant a capability, release a
resource, or perform an effect. Self-report and report-only policy can never
create effect authority.

The decisions are:

- `report_only_candidate`: structural and mode-specific operational evidence
  is complete enough for an authorized runtime owner to consider separately;
- `require_context`: pre-execution evidence is incomplete and no effect is
  represented as having occurred;
- `not_admitted`: the packet represents an unsafe, contradictory, post-effect,
  incomplete post-execution, or unsettled state;
- `legacy_unverified`: an input does not opt into v1 and remains backward
  compatible without acquiring v1 verification.

None of these decisions authorizes execution. Runtime or provider enforcement
requires a separately owned promotion, adapter, and effect decision.

A plan `phase_transition` and an AI execution-mode transition are different
state changes. When both occur, bind the phase chain here and a separate
[`ai-execution-mode-transition/v1`](../ai-execution-mode-transition-contract/README.md)
packet. Neither report supplies the other's authority or observation.

## Common Invariants

Every v1 packet:

1. binds a sanitized instruction ID, revision, and `sha256:` content digest;
2. selects exactly one of `communication`, `investigation`, `single_task`,
   `loop`, `orchestration`, or `session_control` and binds the exact selected
   catalog digest;
3. records `pre_execution`, `post_execution`, or `phase_transition` and never
   uses post-effect evidence as a preflight;
4. for a mutating mode, binds an independently evidenced
   `issue-execution-intake/v2` record whose decision is `execute_now`; the
   checker reports that decision but never derives or authorizes it;
5. keeps requested and observed Task Root/worktree/HEAD/tree facts distinct;
6. keeps roadmap `planRevision`, selected `phaseRevision`, supplied source
   plan, canonical state, snapshot, predecessor disposition, and transition
   chain distinct and digest-bound;
7. keeps assignment input transport, worker-side Task acknowledgement, output delivery, validation,
   completion signal, Dispatch completion, release, and resource settlement
   separate;
8. resolves every owner, typed capability, plan, checkpoint, transition,
   snapshot, intake, validation, completion, and settlement reference through
   a unique, fresh evidence-index entry that declares the exact consumed
   `bindingKinds` role, including an exact digest whenever the referencing
   field supplies one;
9. records evidence origin and freshness without raw prompts, transcripts,
   credentials, absolute local paths, or mutable provider-private locators;
10. sets `authorityEffect: none` and `acceptedAsEvidence: false`;
11. binds `integrity.packetDigest` to canonical sorted JSON after removing that
    field.

## Six-Mode Semantics

| Mode              | Required operational evidence                                                                                                                                                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `communication`   | no target, assignment, execution effect, or durable output claim                                                                                                                                                                                                                                               |
| `investigation`   | exact read-only source target and explicit absence of writer/effect authority                                                                                                                                                                                                                                  |
| `single_task`     | exact requested/observed Task Root/worktree/HEAD/tree, one acknowledged assignment, bounded writer/effect authority and write paths, output/validation, and applicable settlement                                                                                                                              |
| `loop`            | all single-task rules plus separately bound roadmap plan, source-phase and canonical-phase projections, a checkpoint, stage-appropriate contiguous transition evidence, revision bound, and stop bound                                                                                                         |
| `orchestration`   | all loop rules plus at least two acknowledged assignments, dependency shape, aggregation owner, exact Dispatch completion signal, release, and per-resource settlement; v2 also requires an exact capability probe and post-execution runtime convergence; retained resources name owner/reason/wake condition |
| `session_control` | exact session/action/current and expected revision plus owner authority; workspace or external authority is never inherited                                                                                                                                                                                    |

Legacy inputs that do not opt into v1 or v2 are classified
`legacy_unverified`. They remain usable under their existing report-only
contracts but cannot be represented as v1- or v2-admitted.

For v2, `inputTransportReceiptRef` proves only transport. Every assignment also
binds `workerTaskAcknowledgementRef` and the exact acknowledged instruction
digest. Orchestration capability probes separately classify placement, Task
acknowledgement, output delivery, `worker_done`, Dispatch closure, and resource
disposition as `verified`, `failed`, `unknown`, or `not_applicable`. Every stage
must be `verified`; an explicit failure is `not_admitted`, while missing or
unknown pre-execution evidence requires context. Post-execution orchestration
also binds a fresh `runtime-operation-convergence-report/v2` whose decision is
`converged`.

A `phase_transition` packet, or any packet whose supplied source-phase and
canonical-phase ID/state/revision/digest differ, requires a non-empty
contiguous transition chain anchored to both projections. Only an initial
same-projection `pre_execution` packet may use an empty chain, and it must
explicitly set `predecessorDisposition: not_applicable`. The roadmap
`sourcePlan` remains separately bound to `planRevision` and is never compared
as though it were a phase projection.

Assignment, Task, and Dispatch refs are unique; dependencies resolve to other
assignments, are acyclic, and orchestration has a real dependency edge.
Task and Dispatch refs are also globally disjoint, so one cross-kind ref cannot
hide missing inventory through map replacement. An effectful session action
composes with a distinct, independently evidenced
`issue-execution-intake/v2` `execute_now` readiness binding; an observe action
has no intake and may bind only `capability_observe`; effectful session actions
require `capability_session_control` and never inherit `capability_write`.
Intake readiness is separate from session and effect authority.
Communication and investigation never carry intake.

Evidence roles are supplied correlations, not authentication. The caller can
rewrite both a claim and its packet, so role binding does not prove provider
truth, signature validity, or authority. One evidence item may declare
compatible roles such as `session_owner` and `effect_authority`, but intake
readiness must not reuse effect-authority evidence, and a transition record
must not reuse its transition-snapshot evidence.
An absent role binding is a context gap during pre-execution and is denied at
post-execution or transition; a declared but incompatible role is contradictory
and denied at every stage.

Post-execution orchestration requires exact bidirectional Task/Dispatch
inventory coverage, assignment receipts, completion receipts, release
evidence, and independent resource-settlement receipts. Version 2 additionally
requires runtime lifecycle convergence; a stopped Dispatch, absent terminal,
or rejected release can never be normalized into successful release by this
checker.

A pre-execution orchestration packet always carries exact current-execution
`pending` Task and Dispatch inventory for every assignment; `unknown` is a
context gap, `not_applicable` is contradictory, and current pending resources
have no settlement receipt. A fully evidenced
pre-existing retained resource may appear as inherited context when its owner,
sanitized reason, wake condition, and settlement evidence are complete and
role-bound, but it never substitutes for current orchestration coverage.
Communication remains resource-free under its response-only semantics. Only
orchestration may carry current pending Task/Dispatch inventory.
Current-execution `completed`, `released`, or `retained` resources are always
post-effect contamination. The bounded compatibility exception is a resource
marked `lifecycleScope: pre_existing` and `settlement: retained`: it is allowed
only when its retention owner, sanitized reason code, wake condition, and
settlement receipt all resolve through the evidence index. Pre-existing
resources in any other settlement state remain forbidden.

## Check

```sh
node artifacts/loop-architecture/package/instruction-execution-admission-contract/scripts/check_instruction_execution_admission.cjs \
  --input <packet.json> [--json|--pretty] [--expect <decision>]
```

For a parsed, structurally valid v1 packet, the command prints its semantic
decision and exits zero even when the decision is `require_context` or
`not_admitted`. Usage, read, and parse failures exit `2`. Schema, catalog
binding, or packet-integrity failures exit `1`; `--expect` mismatch also exits
`1`. Missing option values, a following option used as a value, duplicate
`--input`/`--expect`, duplicate or conflicting format flags, malformed input,
and unsupported expected decisions are usage failures: stderr contains usage,
stdout is empty, and the exit is `2`. Legacy non-opt-in input exits zero as
`legacy_unverified`.

The built-in schema validator implements only the deterministic JSON Schema
subset used by this package. It has no dependency installation requirement.

## Privacy And Authority

Portable packets use synthetic or opaque stable refs. They must not contain
raw prompts, transcript content, credentials, access tokens, private
reasoning, terminal handles, absolute filesystem paths, or replayable
approvals. Exact runtime selectors may exist only in a separately approved
runtime-local envelope.

The checker is evidence, not authority. `structurallyValid: true`,
`operationallyVerified: true`, or `report_only_candidate` does not admit an
effect, accept output, advance a phase, or settle a resource.
