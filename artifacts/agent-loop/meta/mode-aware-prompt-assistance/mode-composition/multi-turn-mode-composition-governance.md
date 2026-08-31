# Multi-Turn Mode Composition Governance

## Purpose

This governance defines how the six AI execution modes may be retained,
reclassified, suspended, resumed, or composed across conversation turns. It
keeps mode structure separate from permission, capability, ownership,
acceptance, phase state, and effect authority.

The machine-checkable owner is the
[AI Execution Mode Composition Contract](./contract.md).
The contract begins `report_only`; it cannot select or change a live mode.

## One Effective Primary Mode

Each objective revision and mode-state revision has exactly one effective
primary mode. Multi-turn reasoning does not create a blend such as
`investigation + loop`, and a mode name never grants the union of its apparent
capabilities.

Legal composition has only two forms:

1. **Sequential transition** changes the primary mode through the canonical
   mode-transition contract when material facts change.
2. **Bounded nested segment** temporarily uses a lower structural mode to
   discharge part of a higher mode while the higher mode remains primary and
   retains its outer completion, ownership, and settlement obligations.

This rule also applies when one user instruction contains several bounded
requirements. Requirement analysis preserves those scopes and their
dependencies; it does not manufacture one blended route. The owning Workflow
invokes Execution Routing for each scope. Compatible lower scopes may become
explicit nested segments. A higher, incompatible, or objective-changing scope
must wait for an evidence-backed sequential transition. Each invocation binds
its own route revision and mode-reasoning envelope, while the outer Workflow
retains ordering, joins, completion, and settlement.

The primary ladder is:

```text
communication -> investigation -> single_task -> loop -> orchestration
```

`session_control` is an orthogonal suspend/resume branch. It is not a higher
primary mode and cannot host ordinary work segments.

## Containment Policy

Containment follows structural scope, not model strength, task importance, or
authority. Only a lower mode may be nested, and nested work cannot independently
complete or demote its parent.

| Effective primary | Allowed bounded segment modes                                  |
| ----------------- | -------------------------------------------------------------- |
| `communication`   | none                                                           |
| `investigation`   | `communication`                                                |
| `single_task`     | `investigation`, `communication`                               |
| `loop`            | `single_task`, `investigation`, `communication`                |
| `orchestration`   | `loop`, `single_task`, `investigation`, `communication`        |
| `session_control` | none; only session observation or an authorized control action |

Examples:

- a loop may perform a read-only investigation segment and then return to the
  same loop revision;
- orchestration may contain worker-local loops, but aggregation and resource
  settlement still belong to orchestration;
- asking for an explanation during a loop may create a communication segment,
  but delivering the explanation does not complete the loop;
- a request that replaces the objective is not a nested segment. It increments
  the objective revision and triggers full reassessment.

## Prompt-Assistance Envelope Composition

When prompt assistance is used, bind one
[`mode-reasoning-envelope/v1`](../contract.md)
to the exact effective mode and `modeStateRevision`. A sequential transition
supersedes that envelope and requires a new mode profile. A bounded nested
segment receives a narrower child envelope for the segment mode while the
parent envelope and outer completion obligation remain active.

The child may narrow context, evidence, budget, or output obligations. It may
not widen authority, inherit parent effects, change the parent mode, or settle
the parent result. On return, reconcile the child's report-only result and
invalidate parent context only when it adds a material correction, conflict,
unknown, target/checkpoint revision, or owner fact. Prompt bodies and private
reasoning remain runtime-private across both envelopes.

When personalization is active, bind one
[`mode-user-support-projection/v1`](../user-understanding/contract.md)
to the same mode-state revision. A nested segment receives a recipient- and
segment-minimized child projection; it never receives the whole persona by
inheritance. Reaffirm only unchanged, unexpired support items. A user
correction invalidates affected items, a primary mode transition supersedes the
projection, and an objective replacement excludes prior task preferences from
the new context unless the user explicitly restates them.

## Cross-Session Continuity

A new provider or Codex session does not imply a new objective, and a local
session identifier is not the objective identity. Before routing a follow-up,
the Execution Routing Component may inspect runtime-private chronology and emit
one sanitized continuity projection containing only:

- the fine-grained request relation and its normalized objective relation;
- chronology coverage and same-session or cross-session boundary;
- prior effective primary mode and outer-obligation state;
- prior completion-evidence disposition; and
- an opaque portable projection ref.

Do not copy raw prompts, full transcripts, local session paths, provider
handles, or private reasoning into the projection. A cross-session projection
links evidence; it does not merge two session ledgers or make one provider's
session id canonical.

Map routing relations to this contract's stable objective relations:

| Routing request relation                                                                                 | Objective relation |
| -------------------------------------------------------------------------------------------------------- | ------------------ |
| `continue_objective`, `explain_within_objective`, `inspect_within_objective`, `validate_current_outcome` | `unchanged`        |
| `correct_prior_outcome`, `refine_constraints`, `change_execution_surface`                                | `refined`          |
| `replace_objective`                                                                                      | `replaced`         |
| `control_session`                                                                                        | `control_action`   |

`new_objective` initializes a new composition packet rather than becoming an
objective relation inside an existing packet. One packet keeps one stable
`sessionRef`; a successor session starts a new packet whose first turn cites the
sanitized predecessor projection in `assessment.evidenceRefs`.

Partial, unavailable, or conflicting chronology requires context when it could
change the prior primary mode, completion evidence, or outer obligation. A
delivered final response, commit, worker completion, or session end is only an
observation; it does not prove parent completion or settlement. A user
correction makes affected completion evidence conflicting until the native
owner reconciles it.

## Multi-Turn Reassessment

Reassess at every new turn before reusing a prior mode decision. Reaffirm only
when the objective, effect, output, temporal, contribution, capability,
lifecycle, risk, privacy, and session facts remain materially compatible.

At minimum, distinguish these turn relations:

| Relation         | Required handling                                                                   |
| ---------------- | ----------------------------------------------------------------------------------- |
| `unchanged`      | keep objective revision; reaffirm, transition, or nest from new evidence            |
| `refined`        | increment objective revision; invalidate affected context and reassess              |
| `replaced`       | increment objective revision; settle or explicitly retain prior obligations first   |
| `control_action` | keep objective revision; enter the `session_control` branch with an explicit target |

Material changes include a newly requested mutation, an added contribution or
changed contribution-composition requirement, an iteration or checkpoint
requirement, a changed target or owner,
source conflict, unavailable capability, unsettled external effect, privacy
classification, or an explicit stop/suspend/resume action.

Changing execution surface is material only when it changes contribution,
dependency, capability, lifecycle, or session-control facts. One delegated
writer does not imply orchestration. More than one material contribution with
an explicit dependency and contribution shape does, even if one coordinator
ultimately delivers the response. The resulting `orchestration` mode does not
select fan-out/fan-in; the loop-architecture Agentic Architecture,
topology-selection, and coordination Components select and close the compatible
registered pattern.

`unchanged`, `refined`, and `control_action` retain the objective ref;
`replaced` assigns a new ref and cannot begin while the previous objective has
an active outer obligation. Preserve the old objective and its settlement as
provenance rather than rewriting it into the replacement.

## Separate Revision Clocks

Do not overload one conversation-turn number as execution state. Preserve:

- `turnSequence` for conversational order;
- `objectiveRevision` for requirement identity and refinement;
- `modeStateRevision` for observed primary-mode state;
- `phaseRevision` for a selected loop/orchestration phase;
- `eventCursor` for canonical episodic ordering;
- `contextDigest` for the exact assembled execution context;
- `documentManifestRevision` for tracked document projections.

A new turn increments the turn sequence and event cursor. It need not increment
the objective or mode-state revision. An actual primary transition increments
the mode-state revision; a nested segment does not.

Track the outer obligation with a separate action: `preserve` retains the
current state, `activate` opens a bounded task-or-higher obligation, `settle`
closes it only with the primary mode's exact completion evidence, and `clear`
removes a previously settled obligation during a legal demotion. Nested work,
suspend/resume, and missing-context handling may only preserve it. Never combine
settlement and demotion in one unevidenced state jump.

## Context And Memory Transition

Every turn begins from a digest-bound context-tool-memory binding or records why
one is not required for direct communication. Context is immutable evidence:
carry the same digest only when owner facts are unchanged; otherwise assemble a
new digest and link it to its predecessor.

| Event                        | Context action | Working memory | Episodic memory | Recovery memory |
| ---------------------------- | -------------- | -------------- | --------------- | --------------- |
| reaffirm                     | carry          | carry          | append          | none            |
| promote or reclassify        | reassemble     | rebind         | append          | as required     |
| demote                       | reassemble     | rebind/discard | append          | verify settled  |
| bounded nested segment       | reassemble     | rebind         | append          | none            |
| suspend to `session_control` | freeze         | freeze         | append          | checkpoint      |
| resume saved primary mode    | reassemble     | rebind         | append          | verify          |
| objective replacement        | invalidate     | discard        | append          | preserve prior  |

Semantic and procedural memory never change directly from a turn. A turn may
emit a sourced candidate; the owning knowledge or instruction lifecycle must
validate and publish it. Recovery memory is a checkpoint anchor, not a second
runtime state root.

## Document Projection And Retention

Documents are projections of evidence, not mode state. Retain or transition
them by owner and purpose:

| Document class                                                                      | Typical modes                    | Location and lifecycle                                                  |
| ----------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------- |
| response                                                                            | `communication`, any segment     | response channel; ephemeral to delivered                                |
| finding or decision packet                                                          | `investigation`                  | generated artifact; candidate to validated or superseded                |
| task context and target artifact                                                    | `single_task`                    | runtime context and owned source slice; scoped to exact target/revision |
| validation record                                                                   | `single_task` and above          | generated evidence; revision-bound                                      |
| roadmap and executable phase contract                                               | `loop`                           | `docs/plan/**`; planning history, never mutable phase state             |
| checkpoint                                                                          | `loop`, `orchestration`, suspend | recovery anchor; immutable, digest-bound                                |
| dependency graph, contribution packet, architecture-specific completion, settlement | `orchestration`                  | generated/runtime evidence; retained until resource convergence         |
| control receipt                                                                     | `session_control`                | runtime session ledger; no source or knowledge publication              |
| reusable knowledge candidate                                                        | investigation and above          | candidate only until `artifacts/knowledge/**` owner validates           |
| project reference projection                                                        | investigation and above          | candidate only until `docs/reference/**` composition contract publishes |

On promotion, retain compatible lower-mode evidence and add the higher-mode
contract; do not rewrite history. On demotion, settle higher-mode resources and
freeze or supersede their mutable projections. On objective replacement,
preserve provenance while excluding obsolete material from the new execution
context. On suspend, freeze current context and documents at a checkpoint; on
resume, verify digests before reuse.

Tracked artifacts must never contain raw prompts, full transcripts, private
reasoning, secrets, absolute local paths, or replayable provider/runtime
handles.

## Rubric Placement

Apply the composition rubric at four boundaries:

1. **Turn admission** checks whether current facts are complete enough to
   reaffirm, transition, nest, or require context.
2. **Transition construction** checks canonical path, saved state, authority
   non-expansion, and outer-obligation preservation.
3. **Context and document projection** checks cursor continuity, memory owner,
   lifecycle action, provenance, privacy, and location.
4. **Post-turn reconciliation** checks observed primary mode, revision, event
   cursor, checkpoint, and unresolved obligations.

The mandatory criteria are:

- structural evidence complete;
- one effective primary mode;
- legal transition or containment;
- outer obligation preserved or explicitly settled;
- no authority expansion;
- document lifecycle conformant;
- memory cursor and provenance continuous;
- sensitive content excluded.

Evaluate each component as `supported`, `partial`, `unavailable`,
`conflicting`, or `fails_mandatory`. Any mandatory failure blocks the candidate;
partial, unavailable, or conflicting evidence requires context. Only all
supported criteria produce a report-only candidate. Do not total, average,
weight, rank, or optimize these observations into a permission score.

## Completion Semantics

Response delivery closes only the current response. A nested investigation may
close its finding packet, a single task its exact output, a loop its selected
phase, and orchestration its selected architecture's contribution-completion
contract; none closes an unsettled outer objective by implication.

Completion requires the current primary mode's completion criteria, exact
objective revision, required document and validation evidence, effects, and
resource settlement. If a lower segment finishes while its parent remains
active, return to the unchanged parent state.

## Evaluation And Runtime Promotion

Offline evaluation should include stable, refined, replaced, promoted,
demoted, suspended, resumed, nested, stale, privacy-sensitive, and
outer-obligation adversarial traces. Split labeled traces by objective family
and time so near-duplicate turns do not leak across evaluation sets.

Future runtime promotion should compare the existing selector with the new
policy in shadow mode, report per-transition false promotion/demotion,
containment violations, missing checkpoints, context inflation, latency, and
recovery failures, and use a bounded canary with an independently owned
rollback. Runtime success cannot be inferred from these report-only fixtures.

## Research Basis

The adopted mechanisms are grounded in:

- [W3C SCXML](https://www.w3.org/TR/scxml/) for compound states, legal state
  configurations, entry/exit ordering, and shallow/deep history;
- [W3C PROV-O](https://www.w3.org/TR/prov-o/) and
  [PROV constraints](https://www.w3.org/TR/prov-constraints/) for typed causal
  provenance, invalidation, uniqueness, and ordering;
- [OpenTelemetry Context](https://opentelemetry.io/docs/specs/otel/context/)
  and [Trace API](https://opentelemetry.io/docs/specs/otel/trace/api/) for
  immutable execution-scoped context and causal links;
- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
  and [Playbook](https://airc.nist.gov/airmf-resources/playbook/) for
  context-specific, documented, non-checklist measurement and monitoring;
- [Google SRE canarying guidance](https://sre.google/workbook/canarying-releases/)
  for any later bounded runtime comparison and rollback, not as evidence of a
  current deployment.

Detailed adoption and rejection notes are in the package
[research evidence](./research-evidence.md).
