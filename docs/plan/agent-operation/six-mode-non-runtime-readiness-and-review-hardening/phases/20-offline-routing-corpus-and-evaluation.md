# Phase 20: Offline Routing Corpus And Evaluation

- Phase ID: `phase-20-offline-routing-corpus-and-evaluation`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-routing-contract-owners`
- Predecessor phase: `phase-10-scope-replan-and-runtime-fence`
- Successor phase: `phase-30-agent-review-contract-coverage`
- Canonical state ref: `.collab/memory/six-mode-non-runtime-readiness-and-review-hardening/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Create a sanitized deterministic corpus that exercises all six structural modes,
unresolved routing, reassessment, ownership/authority blockers, and common agent
architecture compatibility without invoking product prompt ingress or runtime.

## Entry Gate

- Phase 10 is completed and this exact revision is ready through one accepted
  transition;
- the accepted input and runtime-path fence digests are unchanged;
- corpus sources, labels, case classes, limitations, and privacy boundaries are
  fixed;
- no runtime or external effect is selected.

## Inputs And Evidence

- accepted routing policy catalog and six-mode reference;
- pre-route workflow-resolution rules and common architecture patterns;
- accepted Phase 10 scope policy/checker;
- local source evidence for missing context, ownership, authority, reassessment,
  lifecycle, and coordinator-only behavior;
- prompt-design quality and offline evaluation boundaries.

## Owned Scope

- define a versioned offline evaluation record and corpus;
- cover `communication`, `investigation`, `single_task`, `loop`,
  `orchestration`, and `session_control` positive cases;
- cover mixed intent, higher-precedence missing facts, foreign workspace,
  authority conflict, direct response, coordinator-only, and reassessment;
- disposition all six mode candidates in every case;
- validate architecture-required/null behavior and compatibility for all six
  common patterns;
- publish bounded synthetic coverage metrics and limitations.

## Non-Scope

- prompt collection, model inference, ingress invocation, live route comparison,
  runtime adapter or persistence work, production metrics, worker dispatch,
  false-positive/negative runtime claims, or effective route changes.

## Allowed Task Kinds

- one `corpus_writer` task;
- read-only `routing_semantics_review` and `privacy_review` after freeze;
- one bounded correction per changed case, schema, semantic, or privacy
  fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Use a pipeline from fixed policy facts to sanitized cases, expected candidate
dispositions, deterministic validation, coverage synthesis, immutable review,
and transition. Every case is data, not an instruction, and every result remains
synthetic offline evidence.

## Observation

Record case-class, mode, pattern, candidate-disposition, blocker, unresolved,
reassessment, required-fact, compatibility, privacy, and checker coverage. Do
not emit prompt content or high-cardinality identities.

## Completion Contract

- all six modes have a positive expected case;
- all six architecture patterns have compatible coverage or an explicit
  rejected/unavailable disposition;
- required unresolved, blocker, direct-response, coordinator-only, and
  reassessment classes exist;
- every case contains all six candidate dispositions and no authority effect;
- policy, agent-review schema, scope policy, and record integrity digests match;
- checker negative regressions reject incomplete coverage, incompatible
  architecture, runtime claims, privacy leakage, and digest drift;
- exact-candidate independent validation and resource settlement are accepted.

## Stop Conditions

Stop on policy drift, ambiguous label semantics, missing candidate disposition,
runtime-effect claim, incompatible pattern, sensitive content, unsupported
metric interpretation, or exhausted retry limits.

## HITL Conditions

Require HITL for a disputed mode precedence, new mode/pattern vocabulary,
privacy exception, runtime-effect interpretation, or waiver of a required case
class.

## Worker Settlement

Do not transition while a corpus revision, validation, review, correction,
terminal, or publication projection is pending or unknown.

## Validation

Run the offline evaluation checker/test suite, scope fence from the accepted
input commit, prompt contract tests, link checks, `git diff --check`, and
`npm run fitness` against one immutable candidate.

## Retry And Replan

Allow one correction per changed corpus, label, schema, compatibility, privacy,
or digest fingerprint. Two identical rejections close the route; three phase
rejections require replan and HITL.

## Blocked External Policy

Record missing owner facts or disputed policy semantics with source, digest,
limitation, and wake condition. Preserve an unresolved case rather than invent
a mode or runtime result.

## Transition And Successor

Make Phase 30 ready only after the exact offline corpus candidate, limitations,
independent review, and resource settlement are accepted. No runtime successor
is selected.

## Rollback

Restore the accepted Phase 10 package revision, preserve rejected corpus evidence
for diagnosis, and supersede only the invalid case-set revision.

## Evidence

Evidence includes source/policy digests, case-set digest, checker/test reports,
coverage/limitation report, candidate commit/tree, independent review, and
transition/settlement receipts.

## Outputs

- versioned sanitized six-mode offline corpus;
- deterministic schema/checker and negative regressions;
- bounded synthetic coverage report;
- Phase 20 transition or typed blocker/replan record.
