# Research Control Protocol

## Records

Keep these records distinct:

| Record                      | Producer                | Consumer                          |
| --------------------------- | ----------------------- | --------------------------------- |
| research objective          | request/demand planner  | competency-question stage         |
| competency questions        | demand planner          | coverage assessor                 |
| provisional knowledge model | model curator           | gap assessor and retriever        |
| knowledge gap               | coverage assessor       | research planner                  |
| research task               | research planner/router | selected specialist               |
| route decision              | expert-pool router      | selected specialist and validator |
| evidence packet             | selected specialist     | source evidence reviewer          |
| claim/model revision        | model curator           | rubric assessor                   |
| rubric assessment           | independent validator   | settlement owner                  |
| Knowledge Projection        | projection curator      | named task consumer               |
| graph projection            | deterministic projector | retrieval adapter/pilot           |

Do not merge a gap, its task, and the resulting claim. Their separate identities
explain why research occurred and whether it resolved the original need.

## State Transition

```text
unexplored
  -> discovered
  -> mapped
  -> covered | partial | missing | blocked
  -> gap open | selected | researching
  -> resolved | retained | blocked
  -> supported | corroborated | conflicted
  -> accepted claim or model revision candidate
```

Coverage, evidence, freshness, scope, and lifecycle are separate axes. A stale
corroborated claim remains stale. A current conflicted claim remains conflicted.

## Priority Decision Table

Apply the first matching rule; do not compute a numeric score.

1. Select a mandatory safety, authority, privacy, required-owner-source, or
   critical-decision gap before any comparative gap.
2. Select a high-decision-impact gap with high/unknown uncertainty and high
   dependency importance.
3. Select a freshness gap when the current decision depends on time-sensitive
   material.
4. Select a conflict gap before producing an unqualified synthesis.
5. Among otherwise eligible gaps, prefer direct coverage gain, independent
   evidence, lower transformation loss, and then lower cost/latency.
6. Defer adjacent, low-impact, historically interesting, or decision-invariant
   gaps with an explicit reason.

## Expert Pool Activation

For one research task:

- enumerate capability refs, not merely specialist names;
- select exactly one capability and specialist;
- retain why the others are not selected;
- ensure non-selected candidates do not perform equivalent work;
- bind fallback, budget, stop, output, and validator;
- consider the pool completed only when the selected output is independently
  accepted for the task.

Multiple questions require separate task and pattern-execution refs. Their
fan-in must preserve dissent and unresolved results.

## External Source Escalation

Escalate from local discovery only when a selected gap requires it. Search
order is owner/official source, standard, original research, implementation
observation, qualified secondary synthesis. Use secondary sources to discover
primary sources or retain interpretation, not to fabricate independent support.

Record no-match, unavailable, denied, invalid response, stale result, and
partial result separately. Re-run time-sensitive searches before material use.

## Model Revision

- `concept_refinement`: same conceptual frame, more precise kinds;
- `facet_discovery`: new independent classification dimension;
- `model_revision`: prior boundary or relation is materially invalid.

Every revision binds prior/new versions, evidence, changed questions, migration,
downstream impact, limitations, and invalidation conditions. Reclassification
never silently changes accepted claim meaning.

## Living Mode

Select living mode only when the question is decision-important, evidence is
likely to change frequently, and new evidence can alter the conclusion. Declare
watch sources, cadence, update trigger, owner, affected claims, query revision,
notification, and retirement criteria. Living mode does not imply continuous
unbounded polling.

## Graph Handoff

Project only explicit authored nodes and edges first. Add deterministic-derived
relations with method refs. Add model-inferred candidates last, with evidence,
confidence, validation, and rejection states. Every query strategy retains a
catalog/lexical or hybrid fallback.

## Settlement

`sufficient/continue` requires every required question covered, mandatory and
qualifying criteria supported, no unresolved material conflict, current-enough
evidence, independent validation, and no unresolved high-priority gap.

`insufficient/request_context` identifies the exact missing cells or selected
task. `blocked/stop` identifies the owner, source, access, privacy, authority,
or repeated-fingerprint condition. `unknown` never becomes an implicit pass.
