# Reusable Artifact Assessment Contract

## Purpose

`reusable-artifact-assessment-contract/v1` defines report-only records for
describing one stable reusable responsibility, evaluating its observed reuse,
and comparing an external capability candidate with existing local coverage.

The contract supports portfolio discovery and improvement. It does not create
an artifact owner, install a skill, connect an MCP server, invoke a tool,
authorize an effect, accept output, promote a component, or retire source.

## Record Families

### `reusable-artifact-responsibility-card/v1`

Describes the source-owned reusable unit:

- stable id, version, status, base responsibility class, specialization, and
  framework/team/personal scope;
- owner, maintainer, intended consumers, purpose, expected outcome, owns, and
  must-not-own;
- source members, generated views, inputs, outputs, interfaces, dependencies,
  compatibility, and consumer refs;
- prompt-contract, skill, knowledge, context, memory, tool, MCP, hook,
  validation, and lifecycle bindings where applicable;
- authority non-effect, privacy, retention, provenance, integrity, migration,
  rollback, supersession, retirement, and review triggers.

### `reusable-artifact-assessment/v1`

Evaluates one exact card revision against immutable observations:

- objective, assessment subject, source revision, card digest, observation
  window, evaluator, and independent reviewer;
- evidence facts classified as `exact`, `derived`, `inferred`,
  `conflicting`, or `unavailable`;
- representative consumers and contexts, accepted outcomes, failures,
  recovery, validation, coordination, cost, privacy, security, and drift;
- mandatory, qualifying, comparative, and observational criteria kept
  separate;
- alternatives, counterevidence, unresolved conflicts, and limitations;
- one disposition from the composition-improvement vocabulary;
- migration, rollback, retirement, expiry, and next review trigger;
- `automaticPromotion: false`, `authorityEffect: none`, and
  `acceptedAsEvidence: false`.

### `external-capability-candidate/v1`

Records an external Skill, CLI, API, SDK, connected app, or MCP surface:

- requested capability and exact local residual gap;
- candidate identity, source, publisher, maintainer, license, version, digest,
  package or endpoint, release and deprecation status;
- transport or execution surface, compatibility, dependencies, install and
  update mechanism;
- filesystem, network, secret, data-disclosure, read, write, external-effect,
  and human-consent requirements;
- schema, capability discovery, authorization, pre-read, receipt, read-back,
  idempotency, cancellation, retry, timeout, failure, fallback, drift, outage,
  rollback, and retirement evidence;
- existing local alternatives and one candidate disposition: `adopt`, `wrap`,
  `build_internal`, `retain_task_specific`, `reject`, or `require_context`.

This record qualifies evidence only. Tool admission and exact effects remain
owned by the tool adapter, work binding, and authority contracts.

## Package Layout

```text
reusable-artifact-assessment-contract/
  README.md
  schemas/
    capability-gap-record.schema.json
    external-capability-candidate.schema.json
    reusable-artifact-assessment.schema.json
    reusable-artifact-responsibility-card.schema.json
    reusable-artifact-inventory.schema.json
    reusable-artifact-observation-summary.schema.json
    reusable-artifact-pilot.schema.json
  vocabularies/
    reusable-artifact-assessment-profile.json
    reusable-artifact-kind-policy.json
    reusable-artifact-relationship-policy.json
  examples/
    capability-gap-record.example.json
    external-mcp-candidate.example.json
    external-skill-candidate.example.json
    external-tool-candidate.example.json
    framework-pilot.example.json
    personal-safe-pilot.example.json
    reusable-artifact-assessment.example.json
    reusable-artifact-responsibility-card.example.json
    team-scope-blocked-pilot.example.json
    capability-failure-pilot.example.json
  scripts/
    check_reusable_artifact_assessment.py
    check_reusable_artifact_pilot.py
    generate_reusable_artifact_inventory.py
    check_reusable_artifact_inventory.py
    summarize_reusable_artifact_pilots.py
    test_reusable_artifact_assessment.py
    test_reusable_artifact_inventory.py
    test_reusable_artifact_pilot.py
  templates/
    reusable-artifact-responsibility-card.md
```

## Stable Unit Rule

One assessment subject is one stable responsibility. Do not assess an entire
directory merely because it shares a path, or split one contract into separate
README, schema, checker, and test subjects when those members jointly implement
one public responsibility.

Source membership and responsibility identity are many-to-one. A file may
support more than one unit only when the owning contract makes the boundaries
explicit.

## Required Decision Order

1. Resolve the current complete inventory and exact card revision.
2. Preserve missing, conflicting, stale, and unavailable facts.
3. Evaluate mandatory authority, ownership, privacy, security, provenance,
   compatibility, and recovery conditions.
4. Compare `reuse_as_is`, `compose_existing`, and `improve_existing` before a
   new or external candidate.
5. Compare external adoption and local wrapping before internal protocol or
   tool construction.
6. Evaluate representative outcome, operation, experience, and net reuse
   evidence.
7. Emit one report-only disposition with counterevidence and a next action.

No weighted total may mask a failed mandatory criterion.

## Inventory Relationships

The future machine-readable inventory and generated views use this closed
relationship set:

- `defines`;
- `consumes`;
- `depends_on`;
- `validates`;
- `generates`;
- `binds_capability`;
- `observed_in`;
- `migrates_from`;
- `supersedes`.

The inventory must retain source and target version or digest when the
relationship is revision-sensitive.

## Evidence And Privacy Boundary

Tracked source may contain sanitized refs, digests, classifications,
limitations, decisions, and aggregate metric definitions. It must not contain:

- prompt bodies or system/developer/user messages;
- transcripts, private reasoning, or hidden evaluator deliberation;
- credentials, tokens, cookies, or replayable approvals;
- absolute local paths, mutable provider handles, or live assignments;
- raw personal preferences or personal memory;
- unbounded tool arguments, results, or retrieved content.

Run-specific cards, assessments, observations, and validation receipts belong
under `.collab/artifacts/<work>/<run>/**`. Mutable selection, assignment,
checkpoint, preference, and retry state belongs under `.collab/memory/**`.

## Inventory Generation

The generator discovers responsibility anchors before grouping members:

- `loop.yaml` identifies one Loop unit;
- `SKILL.md` identifies one Skill unit and its progressively disclosed
  package;
- agent-profile YAML files identify one Agent Profile each;
- contract packages, hooks, knowledge pages, framework governance, registries,
  and root fitness scripts use their existing owner surface;
- source that cannot be assigned without inventing responsibility is retained
  in `unresolvedSourceMembers`.

Classification is a partition: one source member has at most one inventory
owner. The inventory's own generated files, generated registry views,
documentation-surface projections, and current portfolio, semantic-graph,
candidate, replay, and shadow reports are excluded from the input snapshot.
Those files are disposable projections of source artifacts; admitting them as
source would create cyclic, order-dependent digests between generators. The
closed exclusion set is emitted in `sourceSnapshot.excludedGeneratedMembers`
and covered by deterministic tests. Literal cross-artifact source refs are
reported as derived `depends_on` edges; they do not prove semantic dependency,
correctness, current use, or acceptance.

Framework scope is exact only for `artifacts/loop-architecture/**`, whose
canonical source responsibility is declared by this governance. Other source
remains `unresolved` unless an explicit scope owner is available. Directory
names, role names, and current work assignments are not team or personal scope
evidence.

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/generate_reusable_artifact_inventory.py \
  --repo-root . --write

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_reusable_artifact_inventory.py \
  --repo-root .

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_reusable_artifact_inventory.py \
  --repo-root . --record-kind responsibility-card \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/reusable-artifact-responsibility-card.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/test_reusable_artifact_inventory.py
```

The checker verifies closed local invariants, unique membership, relationship
resolution, summary parity, privacy-negative absolute paths, card integrity,
and deterministic generated-view parity. It does not prove stable
responsibility boundaries, ownership truth, reuse value, security, or
promotion eligibility.

## Assessment And External Admission

An assessment binds one exact responsibility-card and inventory revision. It
keeps mandatory, qualifying, comparative, and observational criteria in
separate arrays. Missing or conflicting mandatory facts select
`require_context`; failed mandatory criteria cannot be compensated by a
comparative preference or an observational metric. Scalar scores, weights,
ratings, averages, and totals are prohibited.

A capability-gap record must compare reuse, composition, and improvement of
current local coverage before selecting external search or internal
construction. An external candidate then binds one exact gap and separates:

- source identity, publisher, maintainer, license, version, digest, package or
  endpoint, release state, and protocol revision;
- transport, capability, dependency, installation, update, and compatibility
  evidence;
- filesystem, network, secret, disclosure, read, write, external-effect, and
  human-consent surfaces;
- discovery, authorization, pre-read, receipt, read-back, idempotency,
  cancellation, retry, timeout, failure, fallback, drift, outage, rollback,
  and retirement controls;
- non-compensatory provenance, license, version, compatibility, effect,
  privacy, authorization, fallback, rollback, and retirement gates.

The bundled Skill, tool, and MCP examples intentionally return
`require_context`. They demonstrate that an official format, development
convention, Registry entry, or protocol revision is useful discovery evidence
but is not a qualified installable package, effect binding, or adoption
recommendation. No example installs, connects, authenticates, invokes, accesses
a secret, or performs an effect.

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_reusable_artifact_assessment.py \
  --record-kind assessment \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/reusable-artifact-assessment.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_reusable_artifact_assessment.py \
  --record-kind capability-gap \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/capability-gap-record.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/check_reusable_artifact_assessment.py \
  --record-kind external-candidate \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/external-mcp-candidate.example.json

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/test_reusable_artifact_assessment.py
```

## Safe Pilots And Observation

`reusable-artifact-pilot/v1` binds one framework, team, personal-safe, or
capability-failure exercise to exact component digests, context/tool/memory
refs, bounded attempts, zero external effects, content-free operations,
validation, disposition, limitations, and settlement. It never records an
accepted outcome in this report-only candidate package.

The team example stops with `require_context` because the current inventory has
no exact team scope binding. The personal-safe example validates only an
identity-free template boundary and explicitly captures no preference, memory,
identity, prompt, content, or personal metric. The capability-failure example
exercises unavailable, version-drift, approval-denied, fallback, failure, and
recovery decisions without contacting an external capability.

The deterministic summarizer emits bounded counts and guard observations. When
no exact accepted-outcome join exists, latency, token, tool-call efficiency,
and cost metrics are withheld. It emits no person, user, prompt, content,
worker, Task, Run, worktree, branch, or commit dimension.

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/test_reusable_artifact_pilot.py

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/scripts/summarize_reusable_artifact_pilots.py \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/framework-pilot.example.json \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/team-scope-blocked-pilot.example.json \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/personal-safe-pilot.example.json \
  artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/assessment/examples/capability-failure-pilot.example.json
```

## Adoption Status

The package is an implemented `report_only` candidate. Its schemas,
vocabularies, example, deterministic generator, checker, tests, and generated
registry projection are available, but have not completed independent semantic
review or lifecycle promotion under the
[Reusable Artifact Improvement Program](../../../../../docs/plan/agent-operation/reusable-artifact-improvement-program/00-roadmap.md).

Until those outputs are independently accepted:

- no missing card or field is a strict repository failure;
- unresolved membership, scope, ownership, and consumer evidence remains
  visible rather than receiving inferred defaults;
- the existing component responsibility catalog remains the owner of base
  classes;
- inventory, card, and checker results grant no authority, acceptance,
  integration, retirement, or external capability admission.

## Promotion Requirements

Promotion from documentation-only report-only status requires:

- additive schemas with closed vocabularies and compatibility rules;
- valid, invalid, stale, conflicting, and privacy-negative fixtures;
- deterministic tests and mutation coverage for hard invariants;
- generated registry parity with the source inventory;
- representative framework, team, personal-safe, external-tool, and MCP
  qualification pilots;
- false-positive and false-negative review;
- migration, grandfathering, rollback, and retirement instructions;
- independent validation and an explicit lifecycle transition.

## Related Governance

- [Reusable Artifact Improvement Governance](../reusable-artifact-improvement-governance.md)
- [Component Responsibility Catalog](../../../assessment/engineering-evaluation/decision-rubric/vocabularies/component-responsibility-policy.json)
- [Composition Improvement Review](../reusable-artifact-improvement-governance.md)
- [Agent And Loop Extraction Governance](../agent-loop-extraction-governance.md)
- [Tool Adapter Contract](../../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [Prompt Engineering Contract](../../../execution-preparation/prompt-assistance/README.md)
