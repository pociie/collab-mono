# Loop Operation Modeling CLI Capability Profile

## Knowledge Identity

- Knowledge ID: `knowledge:tool:loop-operation-modeling-cli`
- Knowledge type: `system`
- Status: `current`
- Scope: `Private report-only operation-document graph inspection and pure phase-candidate evaluation`
- Owners: `agent-operation capability and loop-operation-modeling tool owners`
- Tags: `CLI, Langium, XState, loop-operation, document-graph, phase-candidate, validation`
- Last reviewed: `2026-08-18`
- Review cadence: `30 days or on package, grammar, topology, output-contract, or Node support change`
- Content revision: `loop-operation-modeling-cli/v1 at repository plan loop-operation-modeling-agent-cli-adoption`

## Summary

`collab-loop-model` is a private local engineering CLI that produces bounded,
report-only evidence from explicit operation documents and pure phase
candidates. Langium owns replaceable document mechanics and XState owns
replaceable topology mechanics; project domain policies retain semantic and
authority decisions.

## Scope And Applicability

Use this profile after six-mode routing when a task needs semantic `.loopop`
diagnostics, changed-document candidates, or a no-effect phase candidate. It is
not a workspace indexer, language server, lifecycle ledger, workflow runtime,
approval service, settlement source, or public package API.

## Knowledge Claims

| Claim ID                                  | Kind             | Statement                                                                                                                                                            | Confidence | Source refs                                                                       |
| ----------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------- |
| `claim:loop-model-cli:bounded-surface`    | fact             | The CLI accepts bounded explicit inputs and exposes no workspace discovery, watcher, LSP, actor, timer, persistence, or effect path.                                 | high       | `source:loop-model-cli:package`, `source:loop-model-cli:qualification`            |
| `claim:loop-model-cli:framework-boundary` | decision-context | Langium and XState mechanics remain adapter-owned while domain/application owners decide admissibility and report meaning.                                           | high       | `source:loop-model-cli:framework-contract`, `source:loop-model-cli:module-policy` |
| `claim:loop-model-cli:no-authority`       | constraint       | Availability, exit zero, an empty diagnostic set, or `wouldTransition` cannot grant authority, approval, acceptance, integration, settlement, or runtime activation. | high       | `source:loop-model-cli:framework-contract`, `source:loop-model-cli:tool-contract` |
| `claim:loop-model-cli:portable-evidence`  | procedure        | Shared evidence uses the portable report; raw absolute paths and executable details remain in a local execution envelope.                                            | high       | `source:loop-model-cli:tool-contract`, `source:loop-model-cli:agent-workflow`     |

## Sources And Provenance

| Source ID                                  | Authority      | Locator                                                                                                                    | Revision or observation            | Supports                            | Limitations                                |
| ------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------- | ------------------------------------------ |
| `source:loop-model-cli:package`            | owner-document | [Tool package README](../../../apps/tools/loop-operation-modeling/README.md)                                               | package `0.1.0` source             | bounded current surface             | Build readiness is environment-specific.   |
| `source:loop-model-cli:qualification`      | owner-document | [Framework qualification reference](../../../docs/reference/operations/loop-operation-modeling-framework-qualification.md) | accepted non-runtime qualification | framework adoption and limits       | Does not activate agent use.               |
| `source:loop-model-cli:framework-contract` | owner-document | [Operation modeling framework contract](../../agent-loop/meta/loop-operation-model-inspection/contract.md)                 | v1                                 | responsibility boundary             | Report-only contract.                      |
| `source:loop-model-cli:module-policy`      | owner-document | [Module operating model](../../../docs/architecture/module-operating-model.md)                                             | current branch                     | DDD and adapter direction           | General module policy.                     |
| `source:loop-model-cli:tool-contract`      | owner-document | [Tool adapter contract](../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)        | v1                                 | capability/effect/evidence boundary | Live availability still needs observation. |
| `source:loop-model-cli:agent-workflow`     | owner-document | [Agent workflow](../../../docs/operations/agent-workflow.md)                                                               | current branch                     | preflight and portable evidence     | Does not grant tool access.                |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `agent-operation capability owner`
- Method: `source inspection, package tests, contract checks, bounded CLI probes`
- Residual uncertainty: `prepared executable availability varies by checkout and must be probed`

## Capability Map

| Capability                 | Effect    | Surface               | Required evidence                                     | Output                             |
| -------------------------- | --------- | --------------------- | ----------------------------------------------------- | ---------------------------------- |
| capability discovery       | read-only | `capabilities --json` | prepared executable and version                       | supported operations and limits    |
| document graph inspection  | read-only | `graph inspect`       | explicit files, target revision, optional changed IDs | portable graph report              |
| phase candidate evaluation | read-only | `phase evaluate`      | exact request and four gate evidence records          | portable admission/topology report |

Document inputs are bounded to 64 files, 256 KiB per file, and 4 MiB
aggregate. One phase request is bounded to 64 KiB UTF-8 and uses a closed v1
shape.

## Project Use

Resolve this profile through `read_only_validation` after six-mode routing.
Bind exact inputs and capability evidence in a runtime assignment, execute once,
and hand the portable report to a distinct validator or owner. Keep unavailable
or stale capability as a typed gap rather than auto-building in a read-only
assignment.

## Version And Freshness

The source package version is `0.1.0` and currently depends on Langium 4.3,
XState 5.32, and supported Node 22 minors. Refresh on dependency, generated
grammar, phase topology, CLI schema, input limit, output privacy, or Node
support changes.

## Failure And Recovery Boundaries

- Exit `1` is a valid negative report, not a tool crash.
- Exit `2` is an invocation/capability failure and cannot be converted to a
  domain result.
- Target drift invalidates the report.
- A read-only consumer must not run a source-generating build to recover.
- Repeated identical capability failure stops equivalent activation attempts.

## Relationships

- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:external-tool-context-acquisition`
- `knowledge:operation:loop-operation-modeling-framework-qualification`
- [Agent-facing operation reference](../../../docs/reference/operations/loop-operation-modeling-cli.md)

## Retrieval Cues

`collab-loop-model`, `.loopop`, `Langium graph`, `affected document`, `phase
candidate`, `XState topology`, `report-only CLI`, `portable validation`.

## Unknowns And Conflicts

The repository does not publish `dist/`, so each consuming checkout needs a
prepared executable or a separately accepted non-mutating preparation path.
This profile does not resolve that local availability by itself.

## Invalidation And Refresh

Invalidate on package, grammar, generated source, topology, input/output
contract, runtime-support, or non-runtime adoption decision change. Recheck the
exact executable before every new assignment boundary.

## Non-Authority Boundary

This profile grants no execution assignment, source write, phase transition,
authority, approval, acceptance, integration, settlement, Git, or runtime
effect.

## Change History

- 2026-08-18: Added the bounded agent-facing CLI capability and portable
  evidence boundary.
