# Multi-Turn Mode Composition Report-Only Contract And Offline Evaluation

## Selection

This is the single executable phase selected on 2026-08-24 for the requested
multi-turn mode-composition improvement. Six-mode resolution selected one
bounded, local-owner `loop`: inspect current contracts and history, define the
composition model, implement deterministic evidence checks, and validate the
additive documentation slice.

The integration checkout contains unrelated and concurrent changes, including
context-tool-memory additions in common loop-architecture files. This phase
preserves them, uses a new package as its primary write surface, and makes only
small discoverability changes to existing governance and reference documents.

## Goal

Define how a conversation may retain or change its effective primary mode over
multiple turns without merging authority, losing an unfinished outer
obligation, treating response delivery as loop completion, or copying mutable
runtime memory into tracked documentation.

## Inputs

- the current six-mode operation and routing catalogs;
- the mode-transition contract and its primary ladder/session branch;
- context-tool-memory bindings and loop-step receipts;
- selected and held six-mode runtime plans and local implementation history;
- primary specifications for hierarchical state, provenance ordering,
  execution-context propagation, risk measurement, and bounded rollout.

## Owned Outputs

1. `core/multi-turn-mode-composition-governance.md`;
2. `package/ai-execution-mode-composition-contract/` with research notes,
   policy catalog, closed schema, generated example, checker, and adversarial
   tests;
3. bounded links from pre-route, mode-operation, and project-reference views.

## Functional Requirements

- exactly one effective primary mode exists for each objective and mode-state
  revision;
- legal mixing is either a sequential mode transition or one bounded lower-mode
  segment nested under an unchanged higher primary mode;
- objective, turn, mode-state, phase, event-cursor, context-digest, and document
  revisions remain distinct;
- every transition or nested segment preserves causal evidence and the prior
  unsettled outer obligation;
- suspend and resume preserve the saved primary mode and recovery anchor;
- mode-specific document classes have explicit location, lifecycle, ownership,
  and publication boundaries;
- working, episodic, semantic, procedural, and recovery memory retain separate
  owners and transition actions;
- rubric criteria are component observations with mandatory blockers, never a
  weighted authority-like score;
- packets contain refs and digests, not raw prompts, transcripts, private
  reasoning, secrets, absolute local paths, or replayable runtime handles.

## Completion Contract

- the policy catalog contains all six modes and an acyclic lower-mode
  containment relation;
- the schema is closed and the generated example covers reaffirm, promotion,
  suspend, resume, and nested-segment behavior;
- the checker recomputes paths, state revisions, event cursors, rubric
  disposition, memory actions, document lifecycle, and integrity;
- negative tests reject stale sources, skipped paths, illegal containment,
  outer-obligation loss, recovery omissions, direct knowledge publication,
  cursor drift, rubric spoofing, aggregate scores, sensitive keys, and stale
  digests;
- the package remains `report_only`, has `authorityEffect: none`, and is not
  accepted as runtime evidence;
- documentation formatting, links, and loop-architecture fitness pass for the
  touched slice.

## Validation

```sh
node artifacts/loop-architecture/package/ai-execution-mode-composition-contract/scripts/test_multi_turn_mode_composition.cjs

node artifacts/loop-architecture/package/ai-execution-mode-composition-contract/scripts/check_multi_turn_mode_composition.cjs \
  --input artifacts/loop-architecture/package/ai-execution-mode-composition-contract/examples/multi-turn-mode-composition.example.json \
  --pretty

python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

## Retry, Replan, And Stop

Correct package-owned malformed records at most twice for the same fingerprint.
Stop and replan if implementation requires live session mutation, changes under
`apps/**`, raw conversation capture, authority synthesis, or source publication.
Do not relax a mandatory rubric criterion to make a fixture pass.

## Rollback And Successor

Rollback removes only this additive package, governance page, plan slice, and
bounded links. A runtime successor requires an independently labeled multi-turn
holdout, shadow comparison against the current selector, canary limits,
operator-owned rollback, and separate effect and observation owners.
