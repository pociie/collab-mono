# Reusable Agent Loop Specification

`agent-loop/v2` is the native, package-independent source format for one
reusable Loop. A Loop owns a bounded lifecycle, its functional requirements,
input and output ports, Loop-local stages, role bindings, Gate placement,
iteration limits, failure handling, and settlement rule.

Every Loop declares one local `purposeClass` without relying on a central
catalog:

- `work`: realizes one requested outcome and settles its resources;
- `meta`: routes, composes, or coordinates another Loop;
- `improvement`: changes a reusable capability after observations exist;
- `observation`: observes or reconciles exact execution and settlement state;
- `document`: produces or validates a durable document handoff;
- `assessment`: reviews, evaluates, calibrates, or gates an exact subject;
- `preparation`: resolves bounded inputs before execution; and
- `design`: realizes or remediates a design-specific outcome.
- `management`: maintains a reusable policy baseline, applicability,
  conformance obligations, drift disposition, and lifecycle of other Loops;
  it does not execute their functional work.
- `inspection`: diagnoses one exact Loop revision or runtime-neutral Loop
  artifact and emits findings; it does not mutate, accept, or promote it.

Purpose class does not create authority and does not replace the Loop's
functional `domain`. A Workflow may compose Loops from several purpose classes
but owns only their ordering, typed handoffs, joins, and convergence.

The format keeps meaning with the artifact that owns it:

- `requirements/*.json` state the Loop-owned outcome and acceptance criteria;
- `loop.yaml` exposes typed ports and the finite local Workflow;
- `governance.md` owns the Loop's responsibility boundary and decision order;
- `policy/*.policy.json` owns independently reviewable functional rules and
  failure dispositions;
- `skill/*/SKILL.md` owns repeatable operating procedure without owning policy
  or authority;
- Plugin packages may reference native Loop Skills, but a Loop never references
  the Plugin that packages it. Task-relative packaging is resolved through
  `execution-preparation/plugin-capability-resolution` and remains outside the
  native Loop contract;
- `artifacts/agents/**` owns reusable role and Agent Architecture meaning;
- `artifacts/gates/**` owns reusable Gate policy meaning;
- `artifacts/workflows/**` connects Loop ports without copying their semantics.

`checkerBindings` are Loop-local. A checker must live under the owning Loop's
`scripts/**` directory and produces report-only evidence. Common reusable
Hooks are owned under `artifacts/gates/hooks/**` and attached to Gate
definitions. A Loop selects them through a Gate binding's
`hookAttachmentIds`; the exact Gate stage and subject remain Loop-local.

The optional legacy `hookBindings` field is retained for descriptor-compatible
migration only and accepts native `gate-hook/v1` refs, not compatibility
routes. Neither Hook selection nor Checker evidence grants authority or
replaces the Gate result.

New v2 Loops must not use `artifacts/loop-architecture/package/**` as a semantic
owner. Existing package paths remain compatibility evidence during migration,
but a v2 Loop is complete only when its requirement, role, Gate, port, and
settlement owners resolve under their native artifact families.

Runtime prompts, transcripts, private reasoning, credentials, provider
handles, assignments, approvals, and mutable state are forbidden. A valid Loop
has `authorityEffect: none`; validation does not activate it.

Validate all v2 Loop units with:

```sh
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs
node --test artifacts/agent-loop/spec/scripts/test_agent_loops.cjs
```
