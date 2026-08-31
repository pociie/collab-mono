# Pre-Route Workflow Plan Section

This is a bundled planning reference; executable inter-Loop order belongs to
the selected descriptor under `artifacts/workflows/**`.

Use this reference when adding agent architecture and parallel workflow planning
to a repeatable loop plan.

This section should make improvements visible. It should explain how the chosen
agent architecture helps discover root causes, reduce token use, improve speed,
increase quality, and preserve governance compared with a simple linear plan.

## Section Template

```markdown
## Plan Execution Readiness

- Generation handoff and document-validation refs:
- Roadmap ref:
- Active slice:
- Baseline and tool preflight:
- Context capsules and budgets:
- Validation ladder and correction retry scope:
- Canonical evidence ledger:
- Readiness decision:
- Readiness artifact ref:
- Revision cycle:

## Agent Workflow Architecture

### Execution Policy Candidate

- Work purpose:
- High-level AI execution mode:
- Capability requests and owner policy refs:
- Evidence tier and additive capability evidence:
- Coordinator mode:
- Execution surface:
- Human gates:
- Rejected, degraded, or unresolved alternatives:

Keep these as independent axes. This section is not an authority grant, and a
report-only candidate must not be presented as an effective runtime envelope.

### Phase Candidate Extraction

| Phase | Source evidence | Evidence signal | Boundary | Output contract |
| ----- | --------------- | --------------- | -------- | --------------- |
| ...   | ...             | ...             | ...      | ...             |

### Pattern Selection

| Phase | Primary pattern | Nested pattern | Selection reason                                                  |
| ----- | --------------- | -------------- | ----------------------------------------------------------------- |
| ...   | fan_out_fan_in  | expert_pool    | Independent criteria can be reviewed in parallel and synthesized. |

### Role And Communication Policy

| Role | Responsibility | Communication method        | Expected output |
| ---- | -------------- | --------------------------- | --------------- |
| ...  | ...            | parallel_report_aggregation | finding packet  |

### Parallelization And Fan-In

- Fan-out work:
- Shared evidence packet:
- Fan-in owner:
- Aggregation rule:
- Disagreement policy:
- Stop condition:

### Improvement Targets

| Dimension            | Baseline problem | Workflow improvement | Measurement |
| -------------------- | ---------------- | -------------------- | ----------- |
| Root-cause discovery | ...              | ...                  | ...         |
| Token use            | ...              | ...                  | ...         |
| Speed                | ...              | ...                  | ...         |
| Quality              | ...              | ...                  | ...         |
| Governance safety    | ...              | ...                  | ...         |

### Hook, Skill, And Tool Binding

| Phase | Hooks                                     | Skills               | Tool grants | Validation refs |
| ----- | ----------------------------------------- | -------------------- | ----------- | --------------- |
| ...   | pre-route-workflow-resolution, validation | loop-plan-generation | read-only   | ...             |

### Report-Only Policy

- Report-only findings:
- Hard gates:
- Lifecycle hardening required before:

### Agent Architecture Stop Conditions

- Stop if ownership remains ambiguous.
- Stop if fan-out work lacks a fan-in synthesis contract.
- Stop if validation cannot map findings to root cause.
- Stop if a tool grant would widen project or framework policy.
```

## Pattern Selection Guidance

Use evidence signals:

- ordered handoff -> `pipeline`;
- independent review -> `fan_out_fan_in`;
- capability-specific branch -> `expert_pool`;
- produce/validate/revise -> `generator_validator`;
- dynamic worker assignment -> `supervisor`;
- multi-level ownership -> `hierarchical_delegation`.

Do not select patterns from phase names alone.

## Improvement Targets

Prefer two or three explicit improvement targets per plan. Too many targets can
hide the current priority.

Recommended target choices:

- Root-cause discovery: when the current plan finds symptoms but not owners or
  causes.
- Token use: when the work repeatedly rereads large plans, artifacts, or source
  files.
- Speed: when independent reviews or component audits can run in parallel.
- Quality: when generated work needs validator feedback before the next phase.
- Governance safety: when source, route, runtime, or tool grants could cross
  ownership boundaries.
- Reusability: when the same workflow should apply to future plan documents.

## Evidence Packet Rule

For token-sensitive work, define a shared evidence packet before fan-out.

The packet should include:

- source refs;
- scope and non-scope;
- output contract;
- forbidden assumptions;
- validation refs;
- token budget or context budget when relevant.

Each worker should read the packet first and only open additional evidence when
their role requires it.

Do not attach the full roadmap and every historical report to each worker by
default. Keep cross-role history with the coordinator and provide escalation
refs when a worker needs broader discovery.

## Validation Retry Rule

Name the focused, owner, integration, and final validation levels. After a
correction, rerun the smallest scope invalidated by the change. Escalate to the
full set when shared contracts, fixtures, configuration, harness behavior, or
the final delivery gate require it.

## Evidence Projection Rule

When role state, timestamps, validation refs, or recovery facts appear in more
than one report, keep them in a canonical ledger. Generate or reference fan-in,
implementation, and validation views instead of rewriting the same facts.

## Fan-In Gate Rule

Every parallel workflow must define:

- who synthesizes;
- what input reports are required;
- how conflicts are resolved;
- what remains unresolved;
- which findings are report-only;
- which stop conditions block implementation.
- which delivery adapters resolve every primary and nested pattern;
- which authorities own aggregation, commit, recovery, and final reporting.

Without this gate, the plan has parallel activity but no architecture.

## Validation Note

Documentation-only plan updates should run loop architecture checks when
possible. Code tests are not required unless source behavior changes.
