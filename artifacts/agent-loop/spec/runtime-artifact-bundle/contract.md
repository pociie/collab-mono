# Runtime Artifact Bundle Contract

## Purpose

This report-only package defines `runtime-artifact-bundle/v1`, the manifest for
sanitized, immutable artifacts generated while one task-specific loop and agent
composition runs.

The canonical generated root is:

```text
.collab/artifacts/<work-id>/<run-id>/
```

It complements, but never replaces, `.collab/memory/**`. Mutable sessions,
assignments, claims, approvals, worker identity, recovery, and current phase
state remain in memory. Reusable loops, agents, skills, and knowledge remain in
tracked `artifacts/**` packages. The bundle holds content-addressed blueprints,
selection results, sanitized outputs, validation, settlement, and improvement
reviews. Validated bundles are tracked in Git; removing the broad `.collab/`
ignore rule does not make memory, session, runtime, cache, or unreviewed archive
content publishable.

## Role Separation

Artifact producers create sanitized subjects; the materializer writes one new
bundle; the deterministic checker reports manifest and closure findings; the
reconciliation inspector inventories legacy evidence. Phase, validation,
acceptance, runtime, publication, retention, and requalification owners remain
separate and are never replaced by these tools.

## Guaranteed And Discovered Evidence

Schemas, examples, checkers, and source-governance links in this package are
guaranteed local references. Historical file populations, source digests,
sanitation findings, current qualification, runtime state, approvals,
acceptance, and settlement are discovered evidence and must be observed from
their owning surfaces.

## Governance And Guardrails

Runtime Artifact Governance owns the reusable/generated/mutable boundary. The
schema, inspector, materializer, and checker are report-only guardrails for
portable paths, privacy, integrity, producer closure, and lifecycle shape.
Passing a guardrail grants no owner decision or external effect.

## Required Boundary

| Root                   | State class             | Mutation rule                                                 |
| ---------------------- | ----------------------- | ------------------------------------------------------------- |
| `artifacts/**`         | reusable source         | changed only through source review and lifecycle governance   |
| `.collab/memory/**`    | mutable runtime state   | changed by accepted runtime/session owners                    |
| `.collab/artifacts/**` | generated evidence      | append/materialize, validate, settle, then treat as immutable |
| `.collab/archive/**`   | namespaced preservation | evidence-only archive; never an active root                   |
| `.collab.artifact/**`  | legacy compatibility    | no new loop/agent composition output                          |

## Bundle Layout

```text
manifest.json
loops/<loop-id>/blueprint.json
agents/<agent-id>/blueprint.json
composition/selection.json
outputs/<assignment-id>/<output>.json
outputs/<assignment-id>/<explanation>.md
outputs/<assignment-id>/<interactive-view>.html
validation/<validation-id>.json
settlement/<settlement-id>.json
improvement/composition-review.json
```

The exact set is task-dependent. A settled bundle must include validation,
settlement, and improvement-review roles even when there is no promotion
candidate.

### Structure records and expression views

JSON remains the machine contract for blueprints, selection, validation,
settlement, provenance, authority, and lifecycle state. An assignment may also
produce sanitized Markdown or inert HTML as an `output` expression view when a
consumer needs narrative, visual hierarchy, or interactive navigation that a
schema-shaped record cannot express faithfully.

Every non-JSON view binds a semantic artifact identity, consumer, semantic
units present and omitted, source artifact paths, fidelity disposition, and
explanation criteria. Derived views form an acyclic provenance graph. A
`lossless_declared` view cannot name omissions; a lossy view must disclose
every source semantic unit it drops. Linked views preserve the same semantic
artifact identity, and lossless views preserve the source semantic-unit set.
Format conversion never proves semantic equivalence, correctness,
authority, acceptance, or publication. The observable explanation criteria
cover evidence or reasons, meaning for the declared audience, fidelity to the
observable process, knowledge limits, and contrastive context. They do not
request or retain private reasoning.

Every HTML view additionally binds
[`semantic-html-report/v1`](./html-expression-profile.md). The profile declares
the document language and title, exact top-level landmark order, heading-depth
policy, maximum heading depth, and a preorder section plan. Each section plan
binds one semantic tag and content purpose to its parent, heading rank, content
mode, semantic units, and admitted context. The materializer compares the
declaration with the parsed DOM. Synthesis-critical sections require visible
narrative; CSS layout, definition lists, or repeated visual cards cannot stand
in for semantic structure or for an explanation of relationships, assumptions,
implications, conflicts, and limits.
The linked
[element catalog](./html-element-expression-catalog.md) covers the complete
conforming HTML element index, explains why each element would or would not
carry artifact meaning, and fails closed on application controls, executable or
hidden composition, embedded browsing contexts, and unvalidated extension or
foreign-content mechanisms.

## Legacy Phase-Root Reconciliation

Historical evidence may predate the per-run layout and appear directly below
`.collab/artifacts/<work-id>/phase-*`. Do not relabel or rewrite that evidence
as a valid bundle. `legacy-artifact-reconciliation/v1` creates a report-only,
digest-preserving bridge with phase/byte summaries, sanitation counts, property
shape, target identity, and bitemporal currentness. It emits no source content
or runtime-handle values. Inspection admits only root files and `phase-*`
directories; canonical per-run directories are excluded so a newly materialized
bridge cannot recursively ingest itself.

```sh
node artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/inspect_legacy_artifact_root.cjs \
  --repo-root . \
  --source-root .collab/artifacts/<work-id> \
  --work-id <work-id> \
  --run-id <reconciliation-run-id> \
  --observed-at <ISO-8601> \
  --snapshot-ref <immutable-observation-ref> \
  > /tmp/legacy-reconciliation.json

node artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/check_legacy_artifact_reconciliation.cjs \
  --input /tmp/legacy-reconciliation.json
```

`bridge_candidate` is not a materialized bundle or an acceptance decision. A
sanitation finding, symlink, or malformed JSON keeps qualification
`incompatible` until a separately authorized projection is produced.

## Multi-Perspective Manifest

The manifest records independently:

- reusable, loop-local, or dynamic origin;
- loop and agent component digests;
- authority effect (`none` for the manifest);
- Git/worktree source snapshot refs;
- an explicit workflow revision and branch/worktree topology;
- one sanitized work-execution binding from opaque origin instruction/session
  refs to the worktree-local loop and delivery callback policy;
- assignment links from loop and reusable/dynamic agent identities to mutable
  `.collab/memory` state and produced artifact paths;
- workflow-activity links for non-agent orchestration outputs;
- mutable-state and generated-artifact roots;
- sanitized privacy flags;
- artifact evidence roles and retention classes;
- lifecycle, completion, resource settlement, and retention;
- loop, agent, and skill reuse/improvement/promotion dispositions.

No name, role, card state, terminal state, commit, or artifact alone supplies
another view.

Every artifact has exactly one traced producer. Agent work uses an
`assignment` producer and resolves through
`workflow -> loop -> agent -> assignment -> branch/worktree -> artifact`.
Non-agent orchestration uses a bounded `workflow_activity` producer. The
checker rejects missing producers, duplicate output ownership, unresolved
components, branch/worktree mismatch, worktree cycles, and assignment state
outside the declared `.collab/memory` root.

## Materialization

The materializer accepts a sanitized
`runtime-artifact-materialization-request/v1`, refuses overwrite, rejects
absolute paths and prohibited sensitive keys, writes JSON payloads or
sanitized UTF-8 Markdown/HTML through a temporary directory, computes content
digests, builds the manifest, validates it, and atomically renames the new
bundle root. JSON uses a canonical-value digest. Text views normalize line
endings, end with one observable serialization boundary, and use a
serialized-byte digest. HTML rejects scripts, event handlers, forms, embedded
frames or objects, refresh redirects, executable URLs, and remote
subresources.

```sh
node artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/materialize_runtime_artifact_bundle.cjs \
  --input <request.json> \
  --output-root .collab/artifacts/<work-id>/<run-id>

node artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/check_runtime_artifact_bundle.cjs \
  --pretty .collab/artifacts/<work-id>/<run-id>/manifest.json
```

Markdown and HTML both reject embedded active markup and executable URLs.
HTML additionally rejects remote subresources, and Markdown rejects remote
image embeds while retaining ordinary cited links. A view that needs an image
must materialize or reference it through a separately admitted bundle artifact;
the text view must not create an undeclared network read when rendered.

Materialization is a filesystem effect, not runtime activation, dispatch,
acceptance, publication, or promotion.

## Closure And Promotion

A completed or settled bundle must bind one composition improvement review.
Each loop, agent, or skill candidate receives one of:

- `reuse_existing`;
- `improve_existing`;
- `promotion_candidate`;
- `retain_task_specific`;
- `no_candidate`.

`promotion_candidate` requires evidence refs and a promotion-review artifact.
Every entry declares `automaticPromotion: false`. The evidence thresholds and
acceptance owner remain in
[Agent And Loop Extraction Governance](../../improvement/reusable-artifact-capability-lifecycle/agent-loop-extraction-governance.md).

## Validation

```sh
node --test \
  artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/test_runtime_artifact_bundle.cjs

node artifacts/agent-loop/spec/runtime-artifact-bundle/scripts/test_legacy_artifact_reconciliation.cjs
```

The checker validates declared shape, digest scope, path/media pairing,
representation provenance, path origin, privacy, settlement, and improvement
invariants. It does not infer facts from prose or HTML and does not verify
referenced runtime facts, semantic correctness, worktree cleanliness,
independent acceptance, or external delivery.

## Related Governance

- [Runtime Artifact Governance](../../../loop-architecture/spec/runtime-artifact-governance.md)
- [Runtime Work Session Governance](../../work/session-handoff-resume/runtime-work-session-governance.md)
- [Dynamic Loop Composition Contract](../dynamic-loop-composition/contract.md)
- [Dynamic Agent Composition Contract](../../../agents/spec/dynamic-agent-composition/contract.md)
- [Working Memory Governance](../../../agent-loop/execution-preparation/working-memory/governance.md)
- [Composition Improvement Review Hook](../../improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)
- [Work Execution Binding Contract](../../work/issue-worktree-orchestration/work-execution-binding/contract.md)
