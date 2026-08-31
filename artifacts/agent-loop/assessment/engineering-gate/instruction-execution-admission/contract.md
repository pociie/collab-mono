# Instruction Execution Admission Contract

## Purpose

This provider-neutral, report-only package checks whether an instruction has
enough supplied evidence to be considered an execution candidate for one of
the six AI execution modes. It binds instruction identity, the selected mode
catalog, exact worktree and Git observations, authority, roadmap source plan,
source phase projection, canonical phase state, assignments, output,
validation, completion signals, and per-resource settlement without reading
private runtime state.

The checker accepts additive input kinds
`instruction-execution-admission/v1` and
`instruction-execution-admission/v2` and emits the matching report revision.
Those report kinds are `instruction-execution-admission-report/v1` and
`instruction-execution-admission-report/v2` respectively.
Both remain `report_only`, have `authorityEffect: none`, and set
`acceptedAsEvidence: false`. Structural validity, supplied-evidence
correlation, and operational completeness are independent. A structurally
valid packet may still be `require_context`, `not_admitted`, or
`legacy_unverified`.

Revision 1 remains at its historical schema and semantic boundary and reports
`provenanceStatus: unverified_legacy`. It is never reinterpreted as
provenance-complete. Revision 2 composes the unchanged v1 execution facts with
a required nullable typed provenance overlay. A null v2 overlay is readable
missing context before execution, not implicit authority. A complete overlay
reports `provenanceStatus: correlated_supplied_chain`. “Correlated” means only
that caller-supplied refs, digests, roles, and projections agree. It does not
authenticate an actor, verify a signature, read private runtime state, or
grant authority.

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
  schemas/instruction-execution-admission-v2.schema.json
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

## Revision 2 Provenance Chain

V2 requires `currentEnvelopeRef` plus one bounded, connected `envelopes[]`
causal chain. Exactly one envelope is `current`, exactly one envelope is the
causal root, and every supplied predecessor is a typed earlier record rather
than an opaque causation string. Each envelope binds actor and actor evidence;
purpose and channel; instruction identity/revision/digest; Run, objective,
session, and recovery epoch; lifecycle disposition; causal/correlation refs;
and requested, granted, and explicitly denied authority.

The closed actor set is human requester, coordinator, worker, validator,
runtime adapter, provider adapter, and unverified sender. A human authority
issuer arrives through direct user input or a decision gate. A coordinator can
supply coordination only and a validator validation only. Worker, runtime,
provider, replay, and unverified actors cannot issue owner effect authority.
Actor type constrains what is forbidden; it never proves a grant.

Every provenance role resolves both in the v2 binding table and to fresh exact
`packet.evidence`. Authority, HITL, owner acknowledgement, and recovery
decisions use owner-source evidence. Lifecycle, claim, target, and handoff
observations use only their allowed runtime/provider/validator origins.
Self-report and validator evidence cannot satisfy an owner authority role.
Effect authority also equals the v1 `effectAuthorityRef`; actor, lifecycle,
intake, capability, handoff, and effect refs remain distinct.
Each binding projects its exact subject, optional actor kind, and causal scope.
An actor identity therefore cannot be relabelled onto unrelated evidence, and
authority, lifecycle, HITL, handoff, acknowledgement, and recovery evidence
cannot be moved to an unrelated subject or scope while retaining its digest.

The authority-scope digest is recomputed from a closed projection of the
current Run; objective/session refs and revisions; recovery epoch; instruction
digest; target identity/digest; and applicable plan/phase refs and revisions.
Grants, rejection gates, and HITL bind that exact scope. This prevents an
unrelated opaque digest from being relabelled as the current operation while
preserving the report-only trust boundary.

## Lifecycle And Change Semantics

- Rejection gates bind a fresh ledger, total and same-fingerprint counts,
  fingerprint, threshold basis, and scope. Three total or two
  same-fingerprint rejections require a named fresh HITL record.
- HITL names the exact typed human decision envelope and binds its evidence,
  instruction digest, scope, objective revision, fingerprint, and count.
- Pause and resume bind from/to session, objective, and recovery projections.
  Ordinary pause/resume preserves the objective revision; resume advances the
  recovery epoch and keeps execute-now intake distinct from effect authority.
- Handoff composes checkpoint, seal, offer, delivery, acceptance, source
  release, ownership transfer, target claim, and revalidation under one
  capsule. Its aggregate digest is recomputed from the handoff and capsule
  identity plus distinct source and target sessions, and every receipt binds
  that aggregate. Delivery or acceptance alone is never transfer.
- Material objective change is a non-effect human decision in the causal past,
  followed by a distinct successor execution/resume envelope. It binds impact
  review, checkpoint, exact affected-owner acknowledgements, invalidated
  evidence, and fresh HITL.
- Rollback binds one recovery scope, safety checkpoint, separate owner
  decision and its exact causal envelope, target, owned-path digest, from/to
  epoch, and one closed recovery mode. The scope digest is recomputed from
  those projections; `rollback_request` additionally requires the exact
  current target, owned paths, and `recover` session action. History rewrite
  remains false.
- Rejected, replay-only, superseded, stale-Run, replay-channel, and unverified
  terminal records may remain history but cannot supply current source,
  correction, workspace, session, HITL, external-effect, integration, or
  acceptance authority.

`consumed` is the only non-current disposition that may represent a still
applicable typed human decision in the current causal scope. `superseded`,
`rejected`, and `replay_only` are historical only and cannot issue current
authority or satisfy HITL.

Missing required context during `pre_execution` yields `require_context`.
Supplied but stale, wrong-origin, wrong-digest, wrong-scope, contradictory,
reused, or causally inconsistent evidence yields `not_admitted`. Later stages
deny both incomplete and contradictory execution evidence.

## Revision 2 Mode Authority Matrix

Communication and investigation forbid latent privileged grants.
Investigation remains read/observe only. Session observe carries no provenance
effect grant; effectful session actions carry only session-control authority.
Normal single-task, loop, and orchestration execution carries bounded
workspace-write authority. Correction additionally requires separate human
owner correction authority. Delivery additionally requires exact
external-effect authority and fresh HITL. None of these report findings is an
effect receipt.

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
7. keeps assignment input acknowledgement, output delivery, validation,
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

| Mode              | Required operational evidence                                                                                                                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `communication`   | no target, assignment, execution effect, or durable output claim                                                                                                                                                            |
| `investigation`   | exact read-only source target and explicit absence of writer/effect authority                                                                                                                                               |
| `single_task`     | exact requested/observed Task Root/worktree/HEAD/tree, one acknowledged assignment, bounded writer/effect authority and write paths, output/validation, and applicable settlement                                           |
| `loop`            | all single-task rules plus separately bound roadmap plan, source-phase and canonical-phase projections, a checkpoint, stage-appropriate contiguous transition evidence, revision bound, and stop bound                      |
| `orchestration`   | all loop rules plus at least two acknowledged assignments, dependency shape, aggregation owner, exact Dispatch completion signal, release, and per-resource settlement; retained resources name owner/reason/wake condition |
| `session_control` | exact session/action/current and expected revision plus owner authority; workspace or external authority is never inherited                                                                                                 |

Legacy inputs that do not opt into v1 are classified `legacy_unverified`. They
remain usable under their existing report-only contracts but cannot be
represented as v1-admitted.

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
evidence, and independent resource-settlement receipts.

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
node artifacts/agent-loop/assessment/engineering-gate/instruction-execution-admission/scripts/check_instruction_execution_admission.cjs \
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

V2 makes the portable payload policy explicit:

- `synthetic` and `sanitized_metadata` are content-free;
- `managed_content_ref` carries either one classified ref/digest with explicit
  owner authorization, or status-only `access_denied`/`unavailable` with no
  invented content ref;
- `payloadPolicy` is `content_free_refs_only` and `inlineContent` is false;
- bounded lengths and cardinalities prevent unclassified high-cardinality
  content from becoming a portable side channel. A v2 packet is bounded at
  262,144 serialized UTF-8 bytes, 256 evidence items, and 512 packet-ID bytes;
  v1 retains its unchanged legacy boundary.

The shared scanner rejects embedded POSIX, Windows, UNC, `file:` and opaque
absolute locators; URI userinfo; local-path query smuggling; runtime-shaped
Run/Task/Dispatch/session/terminal/runtime IDs; and high-confidence
token/secret material. Credential-free remote URI paths such as
`https://host/tmp/artifact`, repository-relative `docs/...` paths, and
synthetic colon refs remain allowed, including a repository fragment such as
`https://host/#/docs/reference`. URI queries and local-looking fragments remain
visible to the scanner, and percent-encoded single-field values are decoded
before applying the named path and high-confidence provider-token patterns.
The scanner proves only these named families. It cannot universally infer a
secret split across otherwise valid fields or detect every possible encoding.
V2's closed content-free schema and byte/cardinality limits are therefore the
primary portable boundary, not a claim of universal secret detection.

The checker is evidence, not authority. `structurallyValid: true`,
`operationallyVerified: true`, or `report_only_candidate` does not admit an
effect, accept output, advance a phase, or settle a resource.
