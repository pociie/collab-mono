# Knowledge Context Architecture Research Source Strategy

## Purpose

Define the evidence lanes, context budget, and fan-in rules used before this
plan publishes reusable knowledge or changes the loop contract.

## Research Questions

1. Which LLM application boundaries keep model output probabilistic,
   observable, replaceable, and unable to self-grant authority?
2. Which RAG lifecycle concepts are required beyond vector search: ingestion,
   provenance, retrieval, reranking, composition, generation, evaluation,
   feedback, refresh, deletion, and security?
3. Which metadata makes reusable knowledge safe to apply to a particular task,
   repository state, risk class, audience, and context budget?
4. Which role topology gives distinct evidence, applicability, contradiction,
   validation, and publication perspectives without manufacturing consensus?
5. Which gaps in the current Markdown pages, schema, vocabulary, examples,
   hooks, and fitness checks prevent those concepts from being operated?

## Source Families

| Lane                           | Preferred sources                                                                                | Required output                                                                                   | Limitation check                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| LLM application engineering    | provider-neutral standards, original papers, official framework guidance                         | bounded claims about model boundary, structured output, tool authority, observability, evaluation | separate general theory from provider features |
| RAG lifecycle and evaluation   | original retrieval/RAG papers, NIST or equivalent guidance, official evaluation references       | lifecycle, retrieval, grounding, quality, safety, and freshness claims                            | do not reduce RAG to embeddings or one metric  |
| Knowledge reuse and provenance | W3C provenance, information-retrieval and knowledge-management primary sources                   | metadata, transformations, lineage, applicability, conflict, supersession                         | distinguish source truth from derived context  |
| Local architecture             | current source, schemas, tests, governance, indexes, and repository state                        | exact gap inventory and compatible evolution path                                                 | owner documents outrank explanatory pages      |
| Adversarial review             | competing evidence, counterexamples, security guidance, stale-use and prompt-injection scenarios | contradiction packet, abuse cases, residual risk                                                  | disagreement is preserved, not averaged        |

## Agent Architecture

Use a bounded `fan_out_fan_in` research pattern followed by a pipeline gate:

```text
objective + local baseline
  -> independent source-family scouts
  -> local contract/gap analyst
  -> contradiction and safety reviewer
  -> evidence fan-in by curator
  -> independent validation
  -> single publication owner
```

Scouts and reviewers are read-only. The curator may reconcile claims but may
not erase disagreement. The publication owner writes tracked targets only
after source, applicability, and base-digest checks.

## Context Capsules

Each assignment receives only:

- one research question and role boundary;
- the relevant local owner documents and exact baseline commit;
- required source families and current-date observation rule;
- a maximum of twelve material claims and twelve primary source records;
- explicit unknown, contradiction, non-authority, and no-write requirements;
- the expected structured result: findings, sources, gaps, recommendations,
  rejected alternatives, and residual uncertainty.

## Fan-in Gate

The curator accepts a claim only when its source identity and revision are
verifiable, its local applicability is explicit, conflicts are represented,
and its confidence is justified. Material architecture inferences require both
a supporting mechanism and a counterexample review. High-risk security,
privacy, legal, or product-value statements remain limited or require the
authorized human owner.

## Freshness And Citation

External technical claims use primary or official sources observed during this
run. Pages record stable locators, source revision/date, supported claim IDs,
and limitations. Time-sensitive framework or provider behavior is not promoted
to durable theory without a refresh trigger.

## Tool Readiness And Stop Conditions

Before dispatch, verify Orca runtime and orchestration capability, a clean
read-only baseline, one Run consumer, exact Tasks, and worker completion
messaging. Stop research expansion when source lanes cover the questions,
additional agents repeat a correlated perspective, or remaining uncertainty
requires an owner decision rather than more retrieval.
