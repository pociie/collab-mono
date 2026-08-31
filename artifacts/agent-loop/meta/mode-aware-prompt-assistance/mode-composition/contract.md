# AI Execution Mode Composition Contract

## Purpose

This provider-neutral, report-only package evaluates how the six execution
modes are retained or changed across turns. It composes the existing operation,
routing, transition, and context-tool-memory contracts without replacing any of
their owners.

It does not select or mutate a live mode, authorize an effect, publish a source
document, write durable knowledge, accept output, advance a phase, or settle a
resource.

## Layout

```text
ai-execution-mode-composition-contract/
  README.md
  research-evidence.md
  schemas/multi-turn-mode-composition.schema.json
  vocabularies/mode-composition-policy-policy.json
  examples/multi-turn-mode-composition.example.json
  scripts/multi_turn_mode_composition.cjs
  scripts/build_multi_turn_mode_composition_example.cjs
  scripts/check_multi_turn_mode_composition.cjs
  scripts/test_multi_turn_mode_composition.cjs
```

## Composition Model

Exactly one effective primary mode exists at one mode-state revision. The
contract recognizes:

- `reaffirm`, `promote`, `demote`, and `reclassify` on the canonical primary
  ladder;
- `suspend` and `resume` through the orthogonal `session_control` branch;
- `nested_segment`, where a lower mode executes a bounded segment while the
  parent mode and outer obligation remain unchanged;
- `require_context`, which records an incomplete decision without changing the
  primary state.

Mode-state, objective, conversation-turn, event-cursor, context, and document
revisions are independently checked. A nested segment does not increment the
mode-state revision. A real primary transition does.

One user instruction may be decomposed into several bounded requirement
scopes, but this does not authorize a blended mode. Requirement ownership
preserves the outer objective and dependencies; the Workflow invokes routing
and reasoning control separately for each scope. Compatible lower scopes use a
child segment envelope. Higher, incompatible, or objective-changing scopes use
an evidence-backed sequential transition and a successor envelope.

## Packet

`multi-turn-mode-composition/v1` binds:

- exact source catalogs, transition README, context-tool-memory schema, and
  composition-policy digests;
- initial session mode, objective revision, mode-state revision, event cursor,
  saved mode, and outer obligation;
- an ordered sequence of turn source snapshots and objective relations;
- sanitized predecessor-continuity evidence for a cross-session successor,
  referenced from the first turn rather than embedding a session transcript;
- a transition or containment assessment with canonical path;
- an explicit outer-obligation action that separates preservation, activation,
  evidence-backed settlement, and post-settlement clearing;
- eight mandatory component-level rubric observations;
- immutable context transition and five separately owned memory actions;
- a revisioned document manifest with closed class/location/state/action rules;
- result state and a canonical packet digest.

The schema is
[`schemas/multi-turn-mode-composition.schema.json`](schemas/multi-turn-mode-composition.schema.json),
and policy vocabulary is
[`vocabularies/mode-composition-policy-policy.json`](vocabularies/mode-composition-policy-policy.json).

## Decision Semantics

The checker derives one packet disposition:

| Disposition            | Meaning                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `eligible_report_only` | every mandatory component is supported and structural checks pass            |
| `require_context`      | evidence is partial, unavailable, or conflicting without a mandatory failure |
| `blocked`              | a mandatory criterion or structural invariant fails                          |

These are evidence dispositions, not runtime decisions. No total, weighted
score, pass percentage, rank, or threshold may replace a mandatory component.

## Check And Rebuild

```sh
node artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/scripts/build_multi_turn_mode_composition_example.cjs

node artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/scripts/check_multi_turn_mode_composition.cjs \
  --input artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/examples/multi-turn-mode-composition.example.json \
  --pretty --expect eligible_report_only

node artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/scripts/test_multi_turn_mode_composition.cjs
```

The builder is deterministic and owns the checked-in example. The checker
recomputes catalog digests, canonical paths, state continuity, rubric
disposition, lifecycle constraints, and integrity; it does not authenticate
the referenced evidence.

## Privacy And Authority

Only opaque portable refs, bounded reason codes, enums, and digests belong in
the packet. Raw prompts, transcripts, credentials, private reasoning, absolute
local paths, and replayable provider handles are prohibited.

Cross-session continuity starts a successor packet with a new stable
`sessionRef`; it does not mutate the predecessor packet or merge session
ledgers. The successor's first assessment cites the portable continuity
projection and uses the routing result to preserve, nest under, or propose a
transition from the prior primary mode.

Every packet and result remains `report_only`, has `authorityEffect: none`, and
sets `acceptedAsEvidence: false`.

## Relationships

- [Multi-Turn Mode Composition Governance](multi-turn-mode-composition-governance.md)
- [AI Execution Mode Operation Governance](../ai-execution-mode-operation-governance.md)
- [AI Execution Mode Transition Contract](../mode-transition/contract.md)
- [AI Execution Envelope Contract](../../../spec/ai-execution-envelope/contract-overview.md)
