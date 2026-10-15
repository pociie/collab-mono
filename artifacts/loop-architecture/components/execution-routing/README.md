# Execution Routing

## Responsibility

Consume one resolved Requirement Context Handoff decision, normalize its
routing facts, and produce one report-only six-mode route before an Agent
Architecture or Agent Swarm is selected. For a follow-up, distinguish the
current candidate mode from the effective primary mode so a bounded lower-mode
segment cannot silently demote or settle active work.

This Component is the canonical owner of pre-route fact normalization,
non-compensatory routing blockers, least-cost mode selection, explicit missing
and conflicting facts, sanitized same-session or cross-session request
continuity, candidate-versus-primary mode disposition, and route-level
reassessment triggers. The stable pre-route document is an entry router, not a
second policy owner.

Request continuity is a portable projection, not a transcript. It records only
the request relation, chronology coverage, session boundary, prior primary
mode, outer-obligation state, completion-evidence disposition, and an opaque
projection ref. Raw prompt bodies, Codex session files, local paths, provider
handles, and private reasoning remain runtime-private.

The routing result distinguishes:

- `standalone`: a new objective selects its candidate as primary;
- `reaffirm`: the candidate and prior primary mode remain the same;
- `nested_segment`: an active higher primary mode is retained and the lower
  candidate is exposed only as a bounded segment;
- `transition_candidate`: mode-composition and mode-transition owners must
  evaluate a real primary change; and
- `require_context`: chronology, completion, settlement, or another mandatory
  fact is not reliable enough to change the route.

Before the first route, the pattern-independent Requirement Context Handoff
Meta Loop resolves source-attributable requirements, concern slices, Bounded
Context identities, translation evidence, conflicts, unknowns, and the exact
decision digest. Routing consumes that result; it does not parse the raw
message, own Ubiquitous Language, or infer receiver understanding. The same
Meta Loop and semantic-context-fidelity Gate run again at every material
direct or structured user/software-Agent/human-Agent boundary, whether or not
a coordination pattern, Agent Architecture, or Agent Swarm exists. Those
later boundaries are not routing stages.

One user instruction may contain several material responsibilities. The
Requirement Context Handoff Meta Loop first emits sanitized typed obligations
and isolated concern/context slices; Routing does not parse or retain the raw
prompt. `compound-instruction-mode-journey` applies the single-scope resolver
to each ordered obligation, preserves one outer objective, and emits either a
nested segment, a primary transition candidate, or a typed hold. Every
selected scope names its own Mode Reasoning Meta Loop envelope requirement.
Branches, joins, parallel work, Agent Architecture, Agent Swarm, and
coordination remain with their Workflow and topology owners.

`executionSurface` describes how work may be carried, not how many semantic
contributions must be coordinated. A delegated single writer can remain
`one_owner`; orchestration requires multiple material contribution units, but
it does not imply fan-out/fan-in or another particular execution pattern. The
route emits architecture-neutral contribution signals. The Agentic Architecture
Component qualifies a Workflow pattern, Agent Execution Topology Selection
chooses a compatible Agent Architecture and Agent Swarm pair, and Agent
Architecture Coordination applies the selected pattern-specific policy.

`outputShape` uses the same execution-topology boundary. `aggregate` means a
terminal result that must synthesize separately owned material contributions;
it does not describe business data operations. One writer producing one CSV,
report, patch, or dataset remains `artifact` or `validated_candidate`, even if
the content summarizes, joins, merges, or aggregates many records. Likewise,
`contributionShape` counts material contribution owners, not input files,
steps, document sections, responsibility classes, or validation activities.

Policy predicates may only use values declared by `routingDimensions` (or the
two explicitly derived boolean predicates). The policy checker under
`patterns/six-mode-execution-routing/scripts/` rejects undeclared aliases such
as a generic `composable_result`; orchestration names the concrete admissible
output shapes instead. This prevents documentation vocabulary from silently
making a real route unreachable.

For `nested_segment`, current-request contribution signals are emitted under
the segment scope and the preserved outer mode carries no reconstructed signal.
Downstream components must not select an outer topology from segment-only
facts; the effective primary and segment requirements are explicit and remain
separate until mode composition resolves them.

`investigation` is the information-acquisition mode for research, collection,
exploration, unknown-cause inquiry, and current-state evidence gathering. A
criteria-based evaluation of an already bounded subject is `single_task` for
one result, `loop` for bounded repeated evaluation, or `orchestration` when
multiple material contributions require architecture-governed coordination.
Read-only effect alone never makes criteria evaluation an investigation.

## Owned Capability

- `component.json`: typed routing ports and injected policy/tool ports;
- `patterns/`: Component-local six-mode routing policy and its supporting
  policy projections;
- `compliance/requirements.json`: non-compensatory routing invariants and
  prohibited responsibilities;
- `research/six-mode-route-resolution.research.json`: source-to-requirement and
  requirement-to-evaluation trace;
- `algorithms/six-mode-route-resolution/`: pure Python decision engine, local
  schemas, fixtures, and unit tests.
- `research/compound-instruction-mode-journey.research.json`: primary research
  and native-owner evidence for multi-constraint coverage and instruction
  conflict evaluation; and
- `algorithms/compound-instruction-mode-journey/`: deterministic ordered scope
  composition, typed handoffs, transition candidates, and per-scope reasoning
  envelope requirements.

## Does Not Own

Raw-message interpretation, requirement reconciliation, Ubiquitous Language,
Bounded Context translation, receiver acknowledgement, direct Agent handoff,
Agent roles, Agent Swarm membership, instruction admission, capability or
authority grants, provider calls, runtime assignments, and effects.

It also does not own downstream Component activation or ordering. Those
bindings belong to the default execution-control Composition.
