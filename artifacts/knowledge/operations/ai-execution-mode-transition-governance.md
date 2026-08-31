# AI Execution Mode Transition Governance

## Knowledge Identity

- Knowledge ID: `knowledge:operation:ai-execution-mode-transition-governance`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `provider-neutral transition and promotion of the six AI execution operating shapes`
- Owners: `loop architecture owner, execution-governance owner, and project operation owner`
- Tags: `execution-mode, transition, promotion, state-machine, revision-fence, reconciliation, session-control`
- Last reviewed: `2026-08-16`
- Review cadence: `60 days or on mode-catalog, admission, authority, phase, or runtime-state change`
- Content revision: `initial source-backed draft 2026-08-16`

## Summary

The six AI execution modes describe operating shapes, not deployment stages or
control strength. A transition changes the shape required to complete one
objective. Promotion is the special case that crosses one or more boundaries
on the primary structural ladder. `session_control` is an orthogonal suspend
and resume branch, not the strongest mode.

A safe transition is a guarded, revision-fenced state-machine step. It keeps
classification, policy decision, effect execution, and observed-state
reconciliation separate. A report, label, requested target, terminal count, or
mode-compatible tool cannot grant the authority or prove that the target mode
became effective.

This procedure deliberately excludes software deployment, release rollout,
canary traffic, production exposure, and control-strength activation.

## Scope And Applicability

Use this procedure when new facts, a new instruction, an objective revision, a
phase transition, a contribution split, an iteration need, or a selected
session action may change one of:

- `communication`;
- `investigation`;
- `single_task`;
- `loop`;
- `orchestration`;
- `session_control`.

Run-specific selectors, decisions, acknowledgements and observations belong in
`.collab/artifacts/<work>/<run>/**`; mutable current state belongs in
`.collab/memory/**`. This page contains reusable procedure only.

## Knowledge Claims

| Claim ID                                           | Kind           | Statement                                                                                                                                                                                               | Confidence | Source refs                                       |
| -------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------- |
| `claim:mode-transition:event-guard-state`          | fact/inference | A mode transition should name a source state, event, guard result and target; the same ordered input must produce the same transition decision.                                                         | high       | `source:w3c:scxml`                                |
| `claim:mode-transition:run-to-completion`          | fact/inference | One transition macrostep settles its internal boundary checks before a new external instruction is consumed; concurrent facts are serialized into a new revision rather than racing one state mutation. | high       | `source:w3c:scxml`, `source:etcd:transactions`    |
| `claim:mode-transition:revision-fence`             | fact/inference | A mutating transition must compare the expected source revision with the observed source revision and reject a stale request.                                                                           | high       | `source:etcd:transactions`                        |
| `claim:mode-transition:decision-effect-separation` | fact/inference | Classification and policy decisions do not execute the transition; indeterminate or not-applicable results remain distinct from permit and deny.                                                        | high       | `source:oasis:xacml`                              |
| `claim:mode-transition:intended-observed`          | fact/inference | Requested and selected target state can differ from the effective observed state; convergence requires a separate observation bound to the same objective and transition revision.                      | high       | `source:ietf:rfc8342`                             |
| `claim:mode-transition:promotion-path`             | local decision | Primary-ladder promotion records every adjacent boundary even when one macrostep requests a farther target, so no context, plan, capability, authority, admission or settlement boundary is skipped.    | high       | `source:local:mode-operation`, `source:w3c:scxml` |
| `claim:mode-transition:session-branch`             | local decision | `session_control` suspends one named primary mode and resumes that exact mode before any separate reclassification; it is not ordered above orchestration.                                              | high       | `source:local:mode-operation`, `source:w3c:scxml` |

## Sources And Provenance

| Source ID                     | Authority        | Locator                                                                                                                                | Supports                                                                                   | Limitation                                                                                 |
| ----------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `source:w3c:scxml`            | primary-external | [W3C SCXML Recommendation](https://www.w3.org/TR/scxml/)                                                                               | event, guard, legal configuration, history, conflict resolution, run-to-completion         | General state-machine standard; local mode evidence and authority remain project-owned.    |
| `source:oasis:xacml`          | primary-external | [OASIS XACML 3.0](https://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-cos01-en.html)                                             | separate decision outcomes and policy decision boundary                                    | Access-control language; this project uses only its decision/effect separation analogy.    |
| `source:etcd:transactions`    | primary-external | [etcd v3.6 transaction API](https://etcd.io/docs/v3.6/learning/api/)                                                                   | atomic compare, revision fencing and concurrent-update rejection                           | Storage primitive; the loop contract does not require etcd or claim distributed atomicity. |
| `source:ietf:rfc8342`         | primary-external | [RFC 8342 Network Management Datastore Architecture](https://www.rfc-editor.org/info/rfc8342/)                                         | requested/intended versus operational state and unknown origin                             | Network configuration model; local adapters must produce equivalent mode observations.     |
| `source:aws:step-functions`   | primary-external | [AWS Step Functions workflow types](https://docs.aws.amazon.com/step-functions/latest/dg/choosing-workflow-type.html)                  | persisted transition history, execution identity and duplicate-start semantics             | Provider workflow behavior; it does not define local effect authority.                     |
| `source:aws:tla`              | primary-external | [Use of Formal Methods at Amazon Web Services](https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf)                        | value of state-machine invariants and counterexample search for subtle concurrent behavior | Industrial evidence, not a proof of this implementation.                                   |
| `source:local:mode-operation` | owner-document   | [AI Execution Mode Operation Governance](../../agent-loop/meta/mode-aware-prompt-assistance/ai-execution-mode-operation-governance.md) | canonical six modes, primary ladder and session branch                                     | Report-only and provider-neutral.                                                          |

## Transition Vocabulary

The primary ladder is structural, from the smallest to the largest execution
shape:

```text
communication -> investigation -> single_task -> loop -> orchestration
```

The transition kinds are:

| Kind         | Meaning                                                        | Required path                                           |
| ------------ | -------------------------------------------------------------- | ------------------------------------------------------- |
| `reaffirm`   | the selected shape is unchanged after reassessment             | one mode                                                |
| `promote`    | the target requires a larger primary shape                     | every adjacent ladder boundary                          |
| `demote`     | settled work now fits a smaller primary shape                  | every reverse adjacent boundary                         |
| `reclassify` | changed facts select another primary shape                     | canonical adjacent path and new classification evidence |
| `suspend`    | one primary mode yields to one explicit session-control action | primary mode, then `session_control`                    |
| `resume`     | session control returns to its saved primary mode              | `session_control`, then the saved mode                  |

A path records evidence boundaries. It does not require useful work to execute
in every intermediate mode. For example, a direct user request may classify as
`loop` while the current mode is `communication`; the macrostep records
`communication`, `investigation`, `single_task`, `loop` so workspace context,
mutation, and phase-plan boundaries cannot be skipped.

## Transition State And Guards

Every packet binds:

- exact mode, operation and routing catalog digests;
- objective identity, revision and content digest;
- source mode, observed state revision and evidence;
- event, transition kind, requested target and expected source revision;
- selected, eligible, incomplete and rejected modes plus unknowns;
- canonical transition path;
- context, plan, capability, authority, admission and resource-settlement
  guards;
- session identity, expected revision and suspended primary mode when the
  branch is used;
- observed mode and revision after an attempted effect.

Unknown is not false, empty, permit, or deny. A missing required guard returns
`require_context`; a blocker, disallowed path, stale revision, self-granted
authority, or contradictory observation is not permitted or requires
reconciliation.

## Graph Invariants

Treat the catalog as a directed labeled graph and check at least:

1. all six vertices are known and unique;
2. the primary ladder is a simple path with no duplicate vertex;
3. `session_control` is outside that path;
4. every primary vertex is reachable from `communication` through adjacent
   promotion boundaries;
5. every primary vertex can contract back to `communication` after settlement;
6. suspend edges enter `session_control` only from a primary vertex;
7. resume edges return only to the recorded suspended vertex;
8. no edge changes objective revision, effect authority, or resource ownership
   implicitly;
9. no requested transition is complete until the target is separately
   observed at a newer state revision;
10. identical canonical packets produce identical decisions and sorted
    findings.

Exhaustive finite-path tests are appropriate for this six-vertex graph. Formal
model checking is optional for the report-only contract, but becomes valuable
if a runtime later enforces transitions or permits concurrent transition
writers.

## Evaluation Measures

Hard invariants are non-compensable: stale revision acceptance, skipped
promotion boundary, session resume to the wrong primary mode, authority
self-grant, non-settled demotion, or observed/source mismatch.

Advisory measures are recorded separately:

- transition decision determinism;
- stale request rejection rate;
- require-context rate by missing guard;
- reclassification rate after new instructions;
- transition-path length and boundary coverage;
- requested/observed divergence rate;
- time to settle resources before demotion;
- repeated identical rejection fingerprints;
- mode churn per objective revision.

No composite score may override a hard invariant.

## Relationships

- `knowledge:operation:ai-execution-mode-operation`
- `knowledge:operation:ai-execution-routing-decision-intelligence`
- `knowledge:governance:independent-assurance-control-activation`
- [AI Execution Mode Transition Contract](../../agent-loop/meta/mode-aware-prompt-assistance/mode-transition/contract.md)
- [Instruction Execution Admission Contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)
- [Work Objective Change Contract](../../agent-loop/work/active-work-change-impact/contract.md)

## Retrieval Cues

`mode transition`, `mode promotion`, `mode demotion`, `reclassify mode`,
`communication to loop`, `single task to orchestration`, `adjacent promotion`,
`transition path`, `revision fence`, `stale transition`, `requested mode`,
`observed mode`, `mode convergence`, `session suspend`, `session resume`,
`saved primary mode`, `six-mode state machine`.

## Runtime Artifact Projection

```text
.collab/artifacts/<work>/<run>/mode-transition/
  transition-request.json
  transition-decision.json
  transition-observation.json
  supersession.json
```

The request and decision have `authorityEffect: none`. An authorized runtime
owner performs any effect separately. The observation proves only supplied
state convergence; it does not accept the work output or advance a phase.

## Tradeoffs

| Choice                       | Benefit                                      | Cost or risk                          | Countermeasure                                                       |
| ---------------------------- | -------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
| adjacent boundary evidence   | prevents skipped context and authority gates | longer packets for large jumps        | one macrostep may contain the full canonical path                    |
| revision fencing             | rejects concurrent stale changes             | a valid request may need reassessment | return the observed revision and changed fact IDs                    |
| session resume to saved mode | deterministic recovery                       | changed objectives need an extra step | resume first, then create a separate reclassification packet         |
| settled demotion             | avoids hiding active writers/resources       | slower scope contraction              | allow explicit retained resources with owner and wake condition only |
| report-only checker          | safe adoption and provider neutrality        | cannot improve runtime by itself      | keep effect adapter and authority as separately selected future work |

## Verification Record

- Decision: `revise`
- Verified by: `implementation-owner source review; independent knowledge verification pending`
- Method: `primary-source comparison, local catalog reconciliation, graph-invariant derivation`
- Residual uncertainty: `no accepted runtime transition owner, authority registry or observed-state adapter is selected`

## Unknowns And Conflicts

- The operation catalog's existing `transitionTargets` are reassessment
  candidates, not atomic executable edges; consumers may currently confuse the
  two meanings.
- The repository has no accepted authority source that lets this report-only
  checker perform a transition effect.
- No live provider observer is selected to prove an effective mode revision.
- Risk-tier-specific requirements for independent transition review remain an
  external governance decision.

## Invalidation And Refresh

Refresh when a mode is added, removed or reordered; selection precedence or
transition targets change; the admission contract changes; session-control
actions change; catalog digest policy changes; a runtime transition adapter is
selected; or any source standard revision changes the claims above.

## Non-Authority Boundary

This page does not select a live mode, authorize a tool or writer, mutate a
session, advance a phase, settle a resource, install a runtime adapter, approve
an objective change, or accept a candidate.

## Change History

- 2026-08-16: Added the initial deployment-independent six-mode transition
  governance model.
