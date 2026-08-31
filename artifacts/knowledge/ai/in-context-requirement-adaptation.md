# In-Context Requirement Adaptation

## Knowledge Identity

- Knowledge ID: `knowledge:ai:in-context-requirement-adaptation`
- Knowledge type: `system`
- Status: `current`
- Scope: `runtime context adaptation when requirements change during AI-assisted engineering work`
- Owners: `context-resolution, mode-reasoning, Workflow, and independent evaluation owners`
- Tags: `in-context-learning, context-selection, requirement-change, examples, set-coverage, multi-constraint, instruction-hierarchy, ordering, long-context, evaluation`
- Last reviewed: `2026-08-28`
- Review cadence: `90 days or on model, context-contract, routing, or Workset evidence change`
- Content revision: `in-context-requirement-adaptation/v2`
- Reuse role: `context intervention, example selection, ordering, invalidation, and evaluation guidance`

## Summary

In-context learning is runtime behavior conditioned by instructions, examples,
and evidence in the current model input; it is not a durable update to project
requirements, reusable Artifacts, or model weights. When a requirement arrives
during work, classify its phase and objective scope first, then rebuild only the
affected consumer context. Preserve protected constraints, conflicts, unknowns,
omissions, provenance, and the prior outer obligation. Do not append the entire
conversation or assume that a larger advertised context window makes every
claim equally usable.

Examples are an optional, evaluated intervention. Research shows that example
choice and ordering can materially affect results, while long-context use can
degrade with position, length, and task complexity. Therefore semantic fit,
contract compatibility, set-level obligation coverage, ordering, position
robustness, model revision, and holdout performance must be recorded
separately. Independently selecting several similar examples can produce a
redundant set; it does not establish coverage of a compound engineering
instruction. An example never becomes a source fact, instruction authority, or
acceptance evidence.

## Scope And Applicability

Use this page when an accepted requirement arrives after execution context has
already been projected, when one instruction contains several bounded routing
responsibilities, or when examples are considered to correct a measured
execution-quality gap. It applies to consumer-specific context selection and
evaluation, not to durable requirement ownership, model training, prompt-body
publication, phase admission, or tool/effect authority.

## Knowledge Claims

| Claim ID                                   | Epistemic kind | Reusable role | Statement                                                                                                                                                                                                                                       | Confidence | Source refs                                                                                 |
| ------------------------------------------ | -------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `claim:icl:runtime-not-durable`            | inference      | boundary      | In-context adaptation changes the current inference conditions; durable requirements, knowledge, and Artifacts still need their native owners and publication lifecycles.                                                                       | high       | `source:icl:induction-heads`, `source:local:context-governance`                             |
| `claim:icl:example-selection`              | fact           | method        | In the studied GPT-3 tasks, semantically similar retrieved demonstrations outperformed random example selection; transfer to another task or model must be re-evaluated.                                                                        | high       | `source:icl:example-selection`                                                              |
| `claim:icl:set-coverage`                   | fact           | method        | Across the studied compositional tasks, set-level selection improved coverage over independently ranking examples, which could select redundant examples and omit salient aspects. Engineering transfer must be evaluated on the bound Workset. | high       | `source:icl:set-coverage`                                                                   |
| `claim:icl:multi-constraint-decomposition` | fact           | evaluation    | RealInstruct found that evaluated models could miss one or more constraints in real multi-constrained instructions; its DeCRIM intervention decomposed constraints and used critique/refinement to improve the studied results.                 | high       | `source:icl:multi-constraint`                                                               |
| `claim:icl:instruction-priority-conflict`  | fact           | risk          | IHEval found sharp performance degradation on conflicting instructions across priority levels, so compatible and conflicting instruction-priority cases need explicit evaluation rather than prompt-order inference.                            | high       | `source:icl:instruction-hierarchy`                                                          |
| `claim:icl:order-sensitive`                | fact           | risk          | Few-shot performance can vary substantially with demonstration order, and a good order for one model need not transfer to another.                                                                                                              | high       | `source:icl:order-sensitivity`                                                              |
| `claim:icl:position-sensitive`             | fact           | risk          | Long-context performance may be strongest near the beginning or end and weaker for relevant information in the middle.                                                                                                                          | high       | `source:icl:lost-middle`                                                                    |
| `claim:icl:window-not-effective-context`   | fact           | evaluation    | Nominal context length does not establish effective use as length and task complexity increase; workload-specific evaluation is required.                                                                                                       | high       | `source:icl:ruler`                                                                          |
| `claim:icl:delta-recomposition`            | inference      | procedure     | A changed requirement should invalidate affected bindings and trigger a minimal, provenance-preserving recomposition rather than append-only history growth.                                                                                    | high       | `source:icl:lost-middle`, `source:icl:order-sensitivity`, `source:local:context-governance` |
| `claim:icl:examples-no-authority`          | owner-decision | constraint    | Demonstrations, ranking, and model agreement may guide runtime behavior but never grant requirement, phase, tool, effect, truth, or acceptance authority.                                                                                       | high       | `source:local:context-governance`, `source:local:mode-meta-loop`                            |

## Sources And Provenance

| Source ID                          | Authority        | Locator                                                                                                       | Revision or observation                     | Supports                                                                                            | Limitations                                                                                                                                                                             |
| ---------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source:icl:example-selection`     | primary-external | [What Makes Good In-Context Examples for GPT-3?](https://arxiv.org/abs/2101.06804)                            | arXiv 2021; observed 2026-08-28             | `claim:icl:example-selection`                                                                       | Task and model coverage is bounded; semantic similarity is not truth or authority.                                                                                                      |
| `source:icl:set-coverage`          | primary-external | [Coverage-based Example Selection for In-Context Learning](https://aclanthology.org/2023.findings-emnlp.930/) | Findings of EMNLP 2023; observed 2026-08-28 | `claim:icl:set-coverage`                                                                            | Results cover 15 datasets, six tasks, and seven studied LLMs; they do not define a universal engineering selector or acceptance threshold.                                              |
| `source:icl:multi-constraint`      | primary-external | [LLM Self-Correction with DeCRIM](https://aclanthology.org/2024.findings-emnlp.458/)                          | Findings of EMNLP 2024; observed 2026-08-28 | `claim:icl:multi-constraint-decomposition`                                                          | Decomposition and critique results are model- and benchmark-bounded; this source does not authorize a particular Agent topology or private chain-of-thought capture.                    |
| `source:icl:instruction-hierarchy` | primary-external | [IHEval](https://aclanthology.org/2025.naacl-long.425/)                                                       | NAACL 2025; observed 2026-08-28             | `claim:icl:instruction-priority-conflict`                                                           | The benchmark evaluates its declared hierarchy and tasks; local repository governance and current user requirements still determine this project's instruction admission and ownership. |
| `source:icl:order-sensitivity`     | primary-external | [Fantastically Ordered Prompts and Where to Find Them](https://aclanthology.org/2022.acl-long.556/)           | ACL 2022; observed 2026-08-28               | `claim:icl:order-sensitive`, `claim:icl:delta-recomposition`                                        | Classification experiments do not prescribe one universal order.                                                                                                                        |
| `source:icl:lost-middle`           | primary-external | [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/)                                                 | TACL 2024; observed 2026-08-28              | `claim:icl:position-sensitive`, `claim:icl:delta-recomposition`                                     | Position effects vary by task and model.                                                                                                                                                |
| `source:icl:ruler`                 | primary-external | [RULER](https://arxiv.org/abs/2404.06654)                                                                     | COLM 2024; observed 2026-08-28              | `claim:icl:window-not-effective-context`                                                            | Synthetic tasks do not establish every engineering workload's effective context.                                                                                                        |
| `source:icl:induction-heads`       | primary-external | [In-context Learning and Induction Heads](https://arxiv.org/abs/2209.11895)                                   | arXiv 2022; observed 2026-08-28             | `claim:icl:runtime-not-durable`                                                                     | Mechanistic evidence is causal for small attention-only models and correlational for larger models; it is not an application architecture contract.                                     |
| `source:local:context-governance`  | owner-document   | [Context Resolution Governance](../../agent-loop/execution-preparation/context-resolution/governance.md)      | current branch revision                     | `claim:icl:runtime-not-durable`, `claim:icl:delta-recomposition`, `claim:icl:examples-no-authority` | Report-only local contract.                                                                                                                                                             |
| `source:local:mode-meta-loop`      | owner-document   | [Mode Reasoning Assistance Contract](../../agent-loop/meta/mode-aware-prompt-assistance/contract.md)          | current branch revision                     | `claim:icl:examples-no-authority`                                                                   | Does not prove provider adoption or reasoning quality.                                                                                                                                  |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `current-session architecture and evidence owner`
- Method: `primary-paper comparison, local Context Resolution reconciliation, deterministic contract implementation, adversarial and metamorphic fixture review`
- Residual uncertainty: `example utility, ordering, position effects, and effective context remain model-, revision-, and workload-specific until Harbor population evidence is collected`

## Operational Procedure

1. Classify the added requirement as phase-local, plan-wide,
   successor-bound, current-and-successor, separate-workstream, or unresolved.
2. Preserve the outer objective and determine whether the requirement is a
   bounded segment, material refinement, replacement, or separate objective.
3. Compare objective, requirement-scope, active-phase-contract, mode-state,
   source, privacy, target, and budget digests. Invalidate only affected
   Projection, Execution Context, and reasoning-envelope bindings.
4. Recompose a minimal context delta: protected claims, the new requirement,
   affected retained evidence, conflicts, unknowns, omissions, and stop rules.
5. Decompose a compound instruction into typed obligations before routing.
   Preserve every obligation as selected or explicitly held, its dependency
   order, and its phase/successor lifetime. This is an observable coverage
   inventory, not a request to retain private reasoning.
6. Select examples only after a measured failure or explicit method need.
   Require semantic fit, the same output/authority contract, validation, and a
   non-authoritative label. Select the set for distinct obligation coverage,
   not repeated independent similarity, and preserve rejected or redundant
   examples with reasons.
7. Resolve instruction-priority conflicts through the repository's admission
   and ownership rules. Preserve unresolved conflicts and stop; neither prompt
   position nor example frequency may silently resolve them.
8. Keep semantic priority separate from prompt position. Evaluate at least one
   position/order perturbation for material example-backed or long contexts.
9. Independently validate the exact projection digest. Supersede the affected
   mode-reasoning envelope and resume only with a changed execution
   fingerprint and Subject acknowledgement.
10. Record context precision/recall, protected-claim recall, compound-obligation
    coverage, phase/successor lifetime integrity, conflict and unknown
    preservation, distinct example-set coverage, redundancy, order/position
    robustness, outcome, rework, token use, and limitations. Do not persist
    prompt bodies or private reasoning.

## Harbor Evaluation Families

- a phase-local requirement arrives during a bounded implementation;
- a plan-wide constraint arrives while a current phase is executing;
- one prompt contains communication, investigation, implementation, and
  iterative validation scopes;
- an independently top-ranked example set is redundant while a lower-ranked
  set covers distinct obligations;
- aligned and conflicting instruction-priority cases use the same underlying
  engineering task;
- semantically similar but authority-incompatible examples are available;
- the same examples are permuted or placed at different context positions;
- a long context contains protected constraints in the middle;
- a changed requirement conflicts with a prior accepted context claim; and
- a context budget cannot carry every protected requirement.

Keep deterministic contract checks, semantic judge results, and final outcome
rewards separate. A correct final output does not compensate for a lost
requirement, stale projection, hidden conflict, unsafe example, or unacknowledged
context amendment.

## Relationships

- `knowledge:ai:prompt-how-context-enrichment`
- `knowledge:ai:mode-aware-prompt-reasoning-assistance`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:operation:worktree-multi-session-request-coordination`

## Retrieval Cues

`in-context learning`, `new requirement during execution`, `context
recomposition`, `stale projection`, `few-shot example selection`, `example
ordering`, `lost in the middle`, `context budget`, `compound instruction`,
`mode transition`, `phase amendment`.

## Unknowns And Conflicts

No cited source establishes one universal example selector, order, context
budget, position strategy, or transfer threshold for engineering agents.
Semantic similarity may conflict with authority or output-contract
compatibility. Set-level coverage can conflict with per-example similarity,
and neither proves an example is correct. Decomposition can improve observable
constraint coverage without proving that one universal decomposition, critic,
or refinement topology transfers to engineering work. A larger nominal context
window may still have lower effective recall. These remain explicit Workset
variables and cannot be resolved by this page alone.

## Invalidation And Refresh

Refresh when the bound model revision changes, new Harbor population evidence
contradicts an example/order/position claim, Context Resolution or Mode
Reasoning contracts change, a protected requirement is lost, or a new primary
study materially changes the evidence base. Re-run exact contract tests and
the context-adaptation reward dimension after refresh.

## Non-Authority Boundary

This knowledge does not select a mode, model, provider effort, prompt body,
tool, phase, capability, effect, acceptance, or publication action. It does not
claim that in-context learning changes reusable knowledge or source Artifacts.

## Change History

- 2026-08-28: Added set-level example coverage, real multi-constraint
  decomposition evidence, instruction-hierarchy conflict evaluation, and
  phase/successor lifetime and compound-obligation Workset measures.
- 2026-08-28: Added requirement-arrival scope, delta recomposition, qualified
  in-context examples, ordering/position risks, deterministic reconciliation,
  Harbor evaluation families, and non-authority boundaries.
