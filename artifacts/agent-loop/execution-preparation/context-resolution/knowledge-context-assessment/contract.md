# Knowledge Context Assessment Contract

## Purpose

This package evaluates whether a provider-neutral retrieval observation,
Knowledge Projection, and consumer Execution Context cover one declared
knowledge need. It separates packet assurance from semantic readiness and
records why a consumer may continue, request more context, or stop.

The contract does not retrieve content, infer semantic truth, select a
provider, expose adapter diagnostics, grant work or tool authority, accept a
phase, or perform an effect.

## Record Kind

`knowledge-context-assessment/v1` contains:

- a need with purpose, risk, failure concerns, and required claim roles;
- a typed retrieval observation;
- immutable Projection and Execution Context bindings;
- requirement coverage and selected/excluded claim dispositions;
- conflict, freshness, unknown, missing, safety, and privacy treatment;
- `sufficient`, `insufficient`, `blocked`, or `unknown` status;
- `continue`, `request_context`, or `stop` recommendation;
- rationale codes, limitations, and `authorityEffect: none`.

`accepted` Projection assurance means the Projection passed its declared
validation. It does not mean the current need is sufficient. Conversely, a
context cannot be sufficient when its bound Projection or Execution Context is
quarantined.

`knowledge-context-adoption-assessment/v1` is the additive Phase 40 assessment
of the exact adoption candidate. It verifies the three role/stage profiles,
domain/rule/contract closure, `2/32/8` predecessor dispositions, five distinct
receipt identities, instruction admission, full/delta equivalence, twelve
deterministic case classes, privacy, typed unavailable runtime and integration
results, and the report-only authority boundary. It never promotes the
candidate or claims runtime materialization, application, acceptance, or
integration.

`knowledge-lifecycle-rubric-assessment/v1` is the report-only semantic
assessment for one exact knowledge/reference target at one lifecycle stage.
It binds the target, common profile and metric catalog by digest; activates
the exact stage criteria; preserves the protected non-compensatory union; and
allows only source-bound, expiring task criteria. It returns `blocked`,
`require_context`, or `eligible_report_only` plus a stage-compatible candidate
route. It cannot publish, mutate, retrieve, apply, accept, or authorize an
effect. The reusable procedure is
[Knowledge and reference lifecycle rubric](../../../../knowledge/operations/knowledge-reference-lifecycle-rubric.md),
and the project operation is
[Knowledge and reference lifecycle rubric operation](../../../../../docs/reference/operations/knowledge-reference-lifecycle-rubric-operation.md).

## Retrieval Observation Vocabulary

- `candidates_found`
- `no_match`
- `unavailable`
- `denied`
- `invalid_response`
- `stale_corpus`
- `partial_result`

These outcomes are deliberately distinct. Timeout, access denial, malformed
output, stale corpus, and no matching claim must not collapse into an empty
successful result. Provider name, query dialect, endpoint, workspace, raw
response, score semantics, and document-count semantics remain in an
adapter-private receipt. The portable assessment may retain only an opaque
`adapterReceiptRef`.

## Decision Invariants

1. Every required need entry has exactly one coverage disposition.
2. Selected and excluded claim refs are disjoint and selected refs are present
   in the retrieval candidate set.
3. `sufficient` requires every required entry to be covered, no missing
   requirements, no unresolved material conflict governed by `block_material`,
   current-enough evidence, and non-quarantined bindings. A material conflict
   remains unresolved when its status is `deferred` or `blocked`; both require
   the overall `blocked`/`stop` disposition under that policy.
4. `no_match`, `unavailable`, `denied`, `invalid_response`, or `stale_corpus`
   cannot produce `sufficient` for a non-empty required need.
5. `continue` is valid only for `sufficient`; `insufficient` requests context;
   `blocked` stops; `unknown` requests context or stops.
6. Rank, retrieval score, keyword, tag, and agent agreement cannot create
   confidence, normativity, authority, capability, or acceptance.
7. Every record has `authorityEffect: none`.

## Check

```sh
python3 artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/check_knowledge_context_assessment.py \
  --input artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/examples/knowledge-context-assessment.example.json \
  --strict
```

The additive Phase 40 assessment uses the repository Node selected by `.nvmrc`
and admitted by `package.json#/engines/node`. Historical measurement records
retain their observed runtime; current generation and checks must not hardcode
or borrow a machine-local executable path.

```sh
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/check_knowledge_context_adoption_assessment.cjs
node --test artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/test_check_knowledge_context_adoption_assessment.cjs
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/generate_knowledge_context_adoption_assessment.cjs --check
```

The stage-bound lifecycle rubric uses the same repository Node boundary:

```sh
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/build_knowledge_lifecycle_rubric_example.cjs --check
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/check_knowledge_lifecycle_rubric.cjs --check-all --pretty
node --test artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/scripts/test_check_knowledge_lifecycle_rubric.cjs
```

These checks prove closed-schema shape, exact profile/catalog/target binding,
stage activation, protected-union retention, evidence-floor and route
derivation, portable observation semantics, role separation, and the
non-authority constants. They do not prove claim truth, source independence,
population representativeness, consumer benefit, or publication acceptance.

The checker is deterministic and report-only. Semantic usefulness still
requires source-backed evaluation and an independently reviewed exact candidate.
Closed-schema fields are rejected before semantic evaluation. Every portable
string, including nested reason codes, unknowns, and limitations, is scanned
for private provider/query/workspace/storage semantics, local paths, and
secret-shaped content.

## Adapter Boundary

Adapters may retain a private receipt containing mechanism identity, revision,
strategy, endpoint reference, corpus workspace, score semantics, attempt,
latency, and sanitized raw-output reference. That receipt is not a portable
knowledge record and must not be embedded into a prompt, domain value, tracked
reference page, or common contract.
