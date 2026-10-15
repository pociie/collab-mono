# Phase 10 — Gap Contract And Rubric

## Outcome

Define one privacy-safe, revision-bound request/decision contract for a
coverage gap or explicit hold, plus a non-compensatory Rubric that prevents a
low-burden or high-score route from hiding missing ownership, evidence,
authority, safety, or settlement facts.

## Owned Changes

- add the hold-resolution input and output schemas under Adaptive Execution
  Control;
- add the stage-based Rubric and its prohibited inferences;
- distinguish gap fact, hold state, HITL boundary, native-owner reassessment,
  and post-settlement RSI observation;
- retain only references, digests, classifications, and sanitized metrics.

## Acceptance Evidence

- schemas parse and reject undeclared fields;
- raw questions, answers, identity, transcripts, runtime handles, and
  authority effects are structurally excluded;
- mandatory and qualifying failures have explicit non-compensatory
  dispositions;
- HITL requires source-access, limitation, and verification references.

## Non-Goals And Stop Conditions

Do not store prompt bodies, answer bodies, or runtime state. Do not infer a
user question merely from `hold`. Stop with `require_context` when exact owner,
discoverability, source decision, or verification facts remain unknown.

