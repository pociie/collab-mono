# Loop Operation Modeling CLI For Agents

## Knowledge Identity

- Knowledge ID: `knowledge:operation:loop-operation-modeling-agent-cli`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Per-prompt selection and report-only use of collab-loop-model by bounded agents`
- Owners: `agent-operation capability, loop-operation, validation, and handoff owners`
- Tags: `agent, CLI, Langium, XState, loop-operation, six-mode, validation, portable-report`
- Last reviewed: `2026-08-18`
- Review cadence: `30 days or on routing, Skill, tool-adapter, CLI, or report-contract change`
- Content revision: `loop-operation-modeling-agent-cli/v1`
- Projection profile ref: `projection:loop-operation-modeling-agent-cli/current`

## Summary

Agents use `collab-loop-model` only after six-mode routing and exact tool
admission. The CLI produces portable document-graph or phase-candidate evidence
for a distinct validator and owner. It never changes phase state or grants
authority, approval, acceptance, integration, settlement, or runtime access.

## Scope And Applicability

Use this procedure when a bounded task needs `.loopop` syntax/reference/impact
inspection or one pure phase-candidate evaluation. Ordinary communication,
session control, workspace discovery, product prompt ingress, live routing,
canonical state, and external effects remain outside this operation.

## Projection Binding

- Projection kind: `knowledge-projection/v1`
- Profile: `projection:loop-operation-modeling-agent-cli/current`
- Consumer/use: `bounded agent or coordinator selecting report-only loop-model inspection`
- Source snapshot: `the exact routing, capability, Skill, adapter, and operation-package revisions listed below`
- Integrity: `bind the page, tool capability observation, and inspection target revision`
- Authority effect: `none`

The Projection exposes portable capability and stop evidence only. Executable
paths, local installation state, runtime handles, and provider configuration
remain adapter-private.

## Knowledge Claims

| Claim ID                                          | Origin  | Kind             | Statement                                                                                                                  | Confidence | Source/input refs                                                                                                                |
| ------------------------------------------------- | ------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `claim:loop-model-agent-cli:route-first`          | source  | procedure        | Six-mode structural routing precedes Skill, tool, and agent selection on every prompt.                                     | high       | `source:loop-model-agent-cli:pre-route`, `source:loop-model-agent-cli:mode-operation`                                            |
| `claim:loop-model-agent-cli:four-layer-binding`   | derived | decision-context | Profile, Skill, tool adapter, and runtime assignment must all resolve; none independently grants execution or authority.   | high       | `source:loop-model-agent-cli:composition`, `source:loop-model-agent-cli:capability`, `source:loop-model-agent-cli:tool-contract` |
| `claim:loop-model-agent-cli:portable-only`        | source  | constraint       | Tracked or shared evidence uses the normalized report and excludes absolute paths and local executable details.            | high       | `source:loop-model-agent-cli:tool-contract`, `source:loop-model-agent-cli:operation-package`                                     |
| `claim:loop-model-agent-cli:negative-is-evidence` | derived | procedure        | A graph finding or denied phase candidate is a valid negative report and must not be collapsed into an invocation failure. | high       | `source:loop-model-agent-cli:skill`, `source:loop-model-agent-cli:operation-package`                                             |

## Sources And Provenance

| Source ID                                       | Authority      | Locator                                                                                                                                                                        | Revision/observation | Supports                              | Limitations                           |
| ----------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- | ------------------------------------- | ------------------------------------- |
| `source:loop-model-agent-cli:pre-route`         | owner-document | [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                            | current branch       | route-first claim                     | Report-only routing evidence.         |
| `source:loop-model-agent-cli:mode-operation`    | owner-document | [Mode operation catalog](../../../artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-mode-operation.policy.json) | catalog v1           | six-mode capability families          | Does not activate a tool.             |
| `source:loop-model-agent-cli:composition`       | owner-document | [Agent composition binding](../../../artifacts/agents/spec/agent-composition-binding-contract.md)                                                                              | current contract     | profile/runtime authority separation  | Runtime assignment remains external.  |
| `source:loop-model-agent-cli:capability`        | owner-document | [Agent capability package](../../../artifacts/agents/spec/capability-package/contract.md)                                                                                      | current contract     | source-managed Skill/profile boundary | No live provider selection.           |
| `source:loop-model-agent-cli:tool-contract`     | owner-document | [Tool adapter contract](../../../artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md)                                               | v1                   | effect and portable evidence          | Needs current capability observation. |
| `source:loop-model-agent-cli:skill`             | owner-document | [CLI Skill](../../../artifacts/agents/agent-operation/skill/loop-operation-modeling-cli/SKILL.md)                                                                              | v1                   | invocation procedure                  | Instructions grant no tool.           |
| `source:loop-model-agent-cli:operation-package` | owner-document | [Inspection operation](../../../artifacts/agent-loop/meta/loop-operation-model-inspection/loop-operation-model-inspection-governance-structure.md)                             | report-only          | role sequence and settlement          | No runtime integration.               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `agent-operation capability owner`
- Method: `contract validation, package tests, black-box CLI probes, repository fitness`
- Residual uncertainty: `independent acceptance and each checkout's executable readiness remain separate`

## Execution-context Boundary

Portable context may contain the six-mode decision, target identity, knowledge
and contract revisions, required capabilities, normalized report, limitations,
and negative findings. It excludes absolute paths, raw terminal output, prompts,
private reasoning, credentials, executable details, mutable handles, and
replayable approvals. Tool success is report evidence only and cannot advance a
phase or establish acceptance, authority, or settlement.

## Operating Procedure

1. Normalize the request and record the six-mode decision.
2. Select the operation only for an explicit graph or phase-candidate question.
3. Resolve the reusable inspector profile and Skill.
4. Compose current `knowledge:tool:loop-operation-modeling-cli`, the adapter
   manifest, required capability ids, and exact target into the assignment.
5. If the prepared executable is unproven, stop with a typed capability gap.
6. Run one bounded CLI operation with portable output.
7. Validate the output schema, privacy, fingerprint, operation invariants, and
   exit semantics.
8. Route the same immutable report to a distinct validator.
9. Hand off accepted evidence to the responsible owner and preserve rejected,
   deferred, and unresolved results.
10. Settle assignments and generated/build outputs without advancing phase
    state.

The current executable limits graph input to 64 explicit documents, 256 KiB
UTF-8 per document, and 4 MiB aggregate. A phase-candidate request is limited
to 64 KiB UTF-8 and must use the closed v1 request shape.

## Role And Mode Use

The inspector is a reusable advisory specialist. Coordinators bind and settle
the operation; validators recheck the exact report; integration owners control
portable handoff. Candidate and phase owners make any later decision through
their own contracts.

`investigation`, `single_task`, `loop`, and `orchestration` may select the
capability. `communication` and `session_control` do not. A mode decision never
widens an agent profile, and an agent profile never bypasses tool admission.

## Evidence, Metrics, And Feedback

Record bounded dimensions only: selected mode, operation, capability outcome,
exit class, diagnostic code/count bucket, phase failure code, duration bucket,
validation disposition, and invalidation reason. Keep target refs, document
ids, paths, commands, assignments, and fingerprints in trace evidence rather
than metric labels. Feed recurring false positives/negatives and capability
gaps to the tool and routing owners; do not silently change thresholds.

## Relationships

- `knowledge:tool:loop-operation-modeling-cli`
- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:loop-operation-modeling-framework-qualification`
- [Selected successor plan](../../plan/agent-operation/loop-operation-modeling-agent-cli-adoption/00-roadmap.md)

## Retrieval Cues

`agent CLI`, `collab-loop-model`, `.loopop`, `graph inspect`, `phase evaluate`,
`portable report`, `read-only validation`, `capability_unproven`.

## Unknowns And Conflicts

The CLI build output is not tracked. A read-only checkout cannot infer
readiness from package source and must receive or observe a prepared executable.
No runtime composition or automatic prompt hook is authorized.

## Invalidation And Refresh

Refresh on request objective, selected mode, target revision, profile, Skill,
tool capability, manifest, package, grammar, topology, output schema, privacy,
or Node support change.

## Non-Authority Boundary

This page and every CLI report have `authorityEffect: none`. They cannot assign
a worker, grant a tool, mutate source, transition a phase, approve, accept,
integrate, settle, commit, publish, or activate runtime integration.

## Change History

- 2026-08-18: Added the report-only agent selection, execution, validation,
  handoff, and settlement procedure.
