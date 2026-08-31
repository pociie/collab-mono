# Agent Knowledge Consumption Contract

## Purpose

This package records how one agent-facing consumer encountered and used a
knowledge source without treating filesystem presence, retrieval, prompt
delivery, or application as the same fact. It provides a portable receipt for
tracked instructions, owner sources, reusable knowledge, project references,
selected plans, local inputs, runtime memory, and derived corpus projections.

The contract does not read an agent session, expose a transcript, activate a
runtime integration, prove semantic correctness, accept a phase, or grant
decision, publication, tool, or effect authority.

## Record Kind

`agent-knowledge-consumption-receipt/v1` binds:

- one sanitized consumer and objective reference;
- one source namespace, stable source ref, and digest;
- the knowledge channel and disclosure class;
- optional Projection, Execution Context, and corpus-projection bindings;
- the greatest observed consumption state;
- evidence refs, omissions, freshness, limitations, and
  `authorityEffect: none`.

## Consumption States

States are monotonic observations, not inferred synonyms:

```text
available < discovered < retrieved < selected < delivered < applied < accepted
```

- `available` means the source existed in an admissible boundary.
- `discovered` means its identity was found.
- `retrieved` means bounded content or metadata was read.
- `selected` means it was deliberately included for the objective.
- `delivered` means a bound consumer received the selected context.
- `applied` means output evidence cites a material use.
- `accepted` means an `acceptanceBinding` names the exact output and digest,
  decision and digest, decider, eligibility source, and authority policy and
  digest. A string with an `acceptance:` prefix is not acceptance evidence, and
  acceptance does not make the knowledge source authoritative.

No later state may be inferred from an earlier one. A terminal, model process,
prompt template, file path, search result, or corpus hit alone proves none of
the later states.

## Channel Boundaries

| Channel                | Portable meaning                                | Additional rule                                                                                       |
| ---------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `instruction`          | admitted tracked instruction                    | instruction precedence remains external                                                               |
| `owner_source`         | canonical project or source evidence            | authority class is not inferred here                                                                  |
| `reusable_store`       | `artifacts/knowledge/**` item                   | stable item/claim refs are preferred                                                                  |
| `contextual_reference` | `docs/reference/**` projection                  | current-use verification remains required                                                             |
| `selected_plan`        | explicitly selected plan or historical analysis | purpose must distinguish the two                                                                      |
| `local_input`          | request-local sanitized input                   | full content is non-portable                                                                          |
| `runtime_memory`       | runtime-owned mutable observation               | source-namespaced workspace-memory and Projection bindings are required; full content is non-portable |
| `derived_corpus`       | disposable index/corpus projection              | corpus-projection binding is required                                                                 |

## Portability And Privacy

Portable receipts must not contain raw prompts, transcripts, private
reasoning, absolute paths, runtime handles, personal data, credentials,
provider names, query modes, endpoints, corpus workspace names, raw responses,
or ranking scores. Local input and runtime-memory channels permit only
`source_ref_only` or `sanitized_projection` disclosure.

Runtime-memory receipts use `workspace-memory:<source-namespace>` and a
sourceRef scoped beneath that exact namespace. They bind the sanitized
workspace-memory Projection by ref and digest: the top-level source ref/digest,
`projectionBinding` record ref/digest, and `workspaceMemoryBinding` Projection
ref/digest must match exactly, while the workspace-memory binding namespace
must equal the top-level source namespace. Neither a shared label nor a
filesystem location proves provenance. Closed-schema fields are rejected before
semantic evaluation, and every nested string value is checked for private
provider/storage/query semantics, local paths, and secret-shaped content.

## Check

```sh
python3 artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/scripts/check_agent_knowledge_consumption.py \
  --input artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/examples/agent-knowledge-consumption-receipt.example.json \
  --strict
```

The checker is deterministic and report-only. It validates portable evidence
shape and state-specific minimum bindings; it does not inspect a live agent or
upgrade the receipt into acceptance evidence.
