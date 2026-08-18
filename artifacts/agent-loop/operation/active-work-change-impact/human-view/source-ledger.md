# Human Operational View Source Ledger

## Authority Statement

Repository contracts, the canonical machine packet, current runtime evidence,
and explicit human decisions retain their existing authority. The external
sources below are design inputs only. They do not approve a plan, establish
current facts, grant capabilities, or override repository governance.

## Design Inputs

| Source                                                                                                                         | Applied idea                                                                  | Application here                                                                                                                  | Authority class   |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| [Addy Osmani, Agentic Engineering](https://addyosmani.com/blog/agentic-engineering/)                                           | Plan, verify, and retain human review in an engineering loop                  | The view separates current status, decision needs, actions, and evidence                                                          | design input only |
| [Addy Osmani, Your parallel Agent limit](https://addyosmani.com/blog/cognitive-parallel-agents/)                               | Human review capacity limits useful concurrency                               | One bounded fan-in view replaces competing per-agent narratives                                                                   | design input only |
| [Addy Osmani, Agentic Autonomy Levels](https://addyosmani.com/blog/agentic-autonomy-levels/)                                   | Autonomy and orchestration authority are distinct                             | A rendered recommendation never becomes effect authority                                                                          | design input only |
| [Addy Osmani, Context Collapse](https://addyosmani.com/agentic-engineering/context-collapse/)                                  | Bounded context and written checkpoints reduce drift                          | The envelope carries digests, refs, freshness, and small fixed sections                                                           | design input only |
| [Diátaxis](https://diataxis.fr/)                                                                                               | Different information needs require different document forms                  | Machine reference, operational view, plan history, and generated evidence remain separate                                         | design input only |
| [W3C PROV-O](https://www.w3.org/TR/prov-o/)                                                                                    | Starting terms for entities, activities, agents, derivation, and invalidation | Source records identify observation, collector, revision, supersession, and invalidation without claiming full PROV-O conformance | design input only |
| [Michael Nygard, Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | Preserve decision context and consequences as durable records                 | Decision receipts and append-only history refs preserve bindings and consequences                                                 | design input only |

## Information Categories

| Category                    | Meaning                                                                    | Example                                                         | May authorize effects?                                         |
| --------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------- |
| Facts / 사실                | Captured machine or runtime evidence at an identified revision             | target commit, assignment-set digest, owner acknowledgement ref | Only through its existing source contract; this view adds none |
| Derived status / 파생 상태  | Deterministic projection from canonical evaluation and freshness           | `revalidation_required`, `STALE_TARGET`                         | No                                                             |
| Human decisions / 사람 결정 | Explicit intent bound to packet, request, target, assignment, and contract | decision receipt                                                | Intent only; capability owners still authorize effects         |
| Proposals / 제안            | Suggested follow-up that has not happened                                  | next action                                                     | No                                                             |
| History / 이력              | Append-only references to prior packets, observations, and decisions       | superseded packet ref                                           | No                                                             |

## Placement Rules

- `docs/plan/**`: planning history, chosen slices, readiness, and delivery
  narrative. It is not a current operations dashboard.
- package contract, schema, skill, and protocol references: durable operational
  rules and machine-facing definitions.
- `.collab/artifacts/**`: generated evidence for a specific digest or run. It is
  output, not source architecture.
- canonical runtime and orchestration stores: current managed lifecycle facts.
  This package references them; it does not duplicate them as a mutable ledger.

## Duplication Controls

The human envelope embeds one canonical packet rather than a translated copy.
All human status and Markdown are derived. Source observations carry revision
or digest bindings, and any drift changes freshness/status while leaving the
packet untouched. Decisions are restated only as validated receipts with exact
bindings. Arbitrary prose is excluded so the view cannot silently become a
second source of truth.
