# Phase 50: Report Production And Delivery

- Phase ID: `phase-50-report-production-and-delivery`
- Phase contract version: `1`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/claude-code-internals-study/00-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capabilities are technical report authorship, reproducible PDF production, independent report assurance, final verification, and delivery/publication ownership`
- Predecessor phase: `phase-40-validation-adaptation-and-publication`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/claude-code-internals-study/phase-50/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `3`
- Authority effect: `none`

## Purpose

Turn the independently validated study synthesis into a detailed reader-facing
technical report, preserve its exact claim/evidence boundary, render an
accessible HTML representation and derived PDF candidate reproducibly, inspect
the actual PDF, and obtain separate frozen-bundle final verification and a
delivery/publication decision.

## Entry Gate

- accepted Phase 40 transition with exact frozen synthesis and claim-ledger
  digests;
- report-production profile accepted for requirement revision 5, including the
  reader, purpose, depth, required sections, output formats, conformance targets,
  qualified tools, known capability gaps, and early-stop protections;
- selected report author, report-production operator, report validator, and
  final verifier have distinct assignments, write roots, context views, claims,
  and settlement rows;
- unresolved source, rights, privacy, mandatory dissent, report-toolchain, font,
  PDF inspection, accessibility, or archival gaps have an explicit stop,
  limitation, or authorized scope decision;
- no report role may treat a prior study validation receipt as validation of a
  new manuscript or rendered PDF.

## Inputs And Evidence

- frozen validated study synthesis, claim ledger, source manifest, conflict and
  unknown registers, code anchors, diagrams with text fallbacks, and learner
  explain-back results;
- `claude-code-internals-study.report-production-profile.example.json` bound to
  the latest requirement revision;
- `deep-technical-study-report-and-pdf-operation.md`, the report stylesheet,
  renderer, fixtures, and checker/test receipts;
- selected report-role cold-start bindings and direct message/acknowledgement
  records;
- canonical session cursor, Working Memory checkpoints, context/tool/memory
  binding, runtime bundle, and settlement contract.

## Owned Scope

- bind the report's reader, decisions, learning outcomes, claim ceiling, and
  question-led information architecture;
- write a detailed manuscript that relates mental model, end-to-end traces,
  exact mechanisms, state ownership, invariants, tradeoffs, failures, recovery,
  security, version limits, conflicts, unknowns, and explain-back prompts;
- attach every material claim to exact evidence class, version, source anchor,
  applicability, confidence, counterevidence, and limitation;
- freeze the manuscript and source assets before rendering;
- render accessible HTML and a searchable, tagged, outlined PDF candidate from
  the frozen source with deterministic tool/version/option/digest receipts;
- validate source semantics and the actual PDF as separate layers, then run a
  human-readable reader-task walkthrough;
- give a distinct final verifier only the frozen report bundle and validation
  record; the verifier accepts, rejects, or returns a bounded correction;
- issue delivery, publish-with-limitations, quarantine, or revise disposition
  through its separately authorized owner;
- settle every report role, candidate, tool session, checkpoint, claim, and
  delivery target before closing the plan.

## Non-Scope

- inventing new product facts while writing the report;
- silently weakening the selected report profile or removing dissent;
- asserting PDF/UA, PDF/A, WCAG, accessibility, archival, product parity, or
  official-source conformance above the evidence and qualified-tool ceiling;
- allowing renderer success or file existence to stand for report correctness;
- activating Orca CLI, Orca Skills, or Orca UI unless the dedicated runtime
  adapter Agent receives an exact explicit selection and activation;
- live self-modification, implicit Skill installation, or automatic tool
  invocation during report production.

## Execution And Handoff Contract

```text
validated study synthesis
  -> report author: outline + manuscript + claim map
  -> manuscript freeze checkpoint
  -> production operator: HTML + PDF + render receipt
  -> report validator: source checks + actual-PDF checks + reader tasks
  -> frozen report-bundle checkpoint
  -> independent final verifier
  -> authorized delivery/publication disposition
  -> per-resource settlement and plan closure
```

Each arrow is a digest-bound direct message followed by delivery observation and
semantic acknowledgement. A recipient may reject a payload for missing evidence,
format loss, stale context, or capability. That rejection does not mutate the
sender's artifact; a correction creates a new candidate fingerprint.

## RSI Capability-Gap Handling

If a role cannot complete a required report or PDF operation:

1. record the exact missing capability, affected output, evidence, urgency,
   permitted effects, and stop/fallback;
2. keep unaffected report work on the current revision running;
3. activate the capability-evolution composition only for that gap;
4. discover existing repository-owned Skills and tool bindings before adapting
   or creating anything;
5. resolve a tool capability and effect boundary without invoking the tool;
6. build a bounded Skill/tool-binding candidate in a separate write root;
7. freeze it and obtain independent Skill and tool-binding validation;
8. adopt it only at a named successor checkpoint with new context, capability,
   lifecycle, and settlement bindings; otherwise retain the existing Agent and
   use the declared fallback or hold the affected output.

The running Agent never edits its own instructions, tool set, authority, memory
policy, or acceptance criteria. Installation, external access, credentials,
publication, and irreversible effects remain separate explicit decisions.

## Completion Contract

Completion requires all of the following, not a scalar score:

- every required report section is present and mapped to accepted questions,
  learning outcomes, claim ledger entries, source anchors, and unknowns;
- prose, tables, code excerpts, and diagrams remain semantically consistent and
  diagrams have accessible text alternatives;
- the frozen manuscript/source digest matches the renderer input and the output
  PDF digest matches the render receipt;
- the actual PDF is inspected for extractable/searchable text, heading/order
  structure at the selected ceiling, links, fonts/embedding evidence, metadata,
  page breaks, overflow, code/table legibility, and representative rendering;
- accessibility and archival claims are no stronger than the qualified
  inspection, assistive-technology, PDF/UA, or PDF/A evidence actually obtained;
- representative readers can complete the declared navigation, mechanism-trace,
  source-following, limitation-identification, and explain-back tasks;
- the final verifier is independent of authoring, rendering, and first-pass
  report validation and checks the unchanged frozen bundle;
- every correction has a new fingerprint and the retry/rejection limits are
  respected;
- all unresolved facts and residual risks have explicit dispositions;
- delivery/publication acceptance and every role, tool, artifact, checkpoint,
  runtime child, and external target have terminal settlement receipts.

## Stop Conditions

Stop the affected branch on an unfrozen or digest-mismatched manuscript,
unsupported factual or conformance claim, missing actual-PDF inspection,
unqualified font/toolchain, missing accessible fallback, validator dependence,
reader-task failure, hidden dissent, stale requirement/context/memory binding,
premature capability activation, unchanged blocker, repeated identical
rejection, exhausted limit, or unsettled external target. Continue independent
ready work where the Workflow frontier proves it unaffected.

## HITL Conditions

Require an authorized human decision for rights interpretation, material scope
or assurance reduction, unresolved mandatory dissent, assistive-technology
acceptance where required, external publication, or continuation after the
rejection limit. New HITL requirements are classified as successor refinements;
they do not discard completed unaffected work.

## Validation

- run the report-production profile checker and negative tests;
- run renderer syntax/tests and one material PDF smoke render in the qualified
  environment;
- run study execution-readiness schema, message, memory-digest, role-separation,
  coverage, and settlement checks;
- run actual-PDF inspection tools selected by the profile and preserve their
  versions, options, stdout/stderr summaries, and output digests;
- conduct representative page, code, table, link, font, metadata,
  accessibility, and reader-task reviews;
- run Markdown/link/reference-knowledge checks and repository fitness for the
  accepted reusable-artifact blast radius.

## Transition, Closure, And Rollback

The transition owner may close the plan only from the exact final-verification,
delivery/publication, and settlement digests. A later study wave or report
revision is new work. Rollback quarantines or supersedes only the unaccepted
report/Skill/tool candidate and preserves source evidence, prior accepted study
outputs, validation failures, dissent, and recovery checkpoints. No cleanup may
erase evidence to manufacture closure.

## Outputs

Produce the report outline, detailed manuscript, claim-to-evidence map,
accessible HTML, derived PDF, render receipt, actual-PDF inspection record,
reader-task validation, independent final-verification report,
delivery/publication or quarantine decision, capability-gap/successor records
when triggered, final settlement, and digest-bound plan-closure record.
