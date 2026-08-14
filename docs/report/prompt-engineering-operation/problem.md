# Prompt Engineering Operation Problem Report

## Status And Scope

- Status: `candidate evidence baseline`
- Observed at: `2026-08-14 Asia/Seoul`
- Snapshot boundary: local Orca public state, Git refs/worktrees/history, and
  sanitized Codex session-event aggregates available at observation time
- Owner: prompt-contract publication owner
- Plan: [Prompt Engineering Operation Roadmap](../../plan/agent-operation/prompt-engineering-operation/00-roadmap.md)
- Reusable knowledge: [Prompt Design And Quality Engineering](../../../artifacts/knowledge/ai/prompt-design-and-quality-engineering.md)
- Authority effect: none

## Summary And Expected State

The repository already separates knowledge, authority, capabilities,
lifecycle, evidence, and source control, but no reusable contract makes a
generated loop or dynamic agent explain why it selected particular prompt
methods, how their interactions are bounded, what evidence evaluates them, and
when repeated reasoning or tool activity must stop.

Expected operation uses a lean, layered, reference-based instruction contract;
selects methods against observed failure classes; validates deterministic
boundaries outside the model; evaluates exact revisions; and stores only
sanitized evidence. Prompt wording cannot substitute for Git preflight,
runtime reconciliation, effect authorization, or independent acceptance.

## Investigation Method And Evidence Boundary

The audit used read-only local inspection and exact repository commands:

1. Orca public worktree/terminal/agent listings were normalized into counts and
   risk cues.
2. Git worktrees, branches, remote refs, merge ancestry, and recent commit
   counts were inspected independently of Orca lineage.
3. Codex JSONL event metadata was parsed for sessions whose recorded working
   directory belonged to this repository. The focused snapshot included files
   dated 2026-08-13 through 2026-08-14; a broader inventory covered
   2026-08-05 through 2026-08-13.
4. Event types, tool names, compaction sizes, turn counts, and provider-reported
   cumulative usage fields were aggregated. Message bodies and tool arguments
   were not copied into this report.
5. Findings were compared with repository owner contracts and current official
   prompting/evaluation guidance. Correlation was not converted into cause.

This report does not retain credentials, full prompts, transcripts, private
reasoning, terminal handles, raw provider output, absolute local paths, or
replayable approvals. Counts can include forks, nested work, repeated
snapshots, and provider-specific accounting semantics.

## Sanitized Observations

### Orca and Git snapshot

- 49 Orca worktrees were visible: 33 marked completed, 11 in progress, and 5
  in review.
- Runtime projection showed 47 active, 1 inactive, and 1 working worktree;
  33 worktrees were simultaneously completed and runtime-active.
- 59 live terminals and 9 agents were visible; 8 agents were done and 1 was
  working.
- Sanitized comment cues included 15 settlement/retention findings, 5
  blocked/hold/pending cues, 5 draft-PR cues, and 1 wrong-base cue.
- Git showed 49 worktrees: 47 clean and 2 dirty. It had 67 local branches and
  56 origin refs; 50 remote refs were merged into `integration`, while 6 were
  not. There were 267 commits in the bounded recent-history window.
- The original integration checkout's public comment disagreed with its live
  Git state, and the settlement checker classified lifecycle reconciliation as
  required. This task therefore moved to a clean isolated worktree at the
  accepted `origin/integration` commit.

These are point-in-time operating observations, not a statement that every
active resource is wasteful or unsafe.

### Codex event snapshot

- The broader inventory contained 499 repository sessions: 101 marked as
  forks, 105 with an agent nickname, and 63 distinct recorded working
  directories.
- The focused snapshot contained 63 sessions, 259 turns, 141 compactions in 42
  sessions, 32 abort events, 98 task-complete events, and 8,146 tool calls.
- The focused snapshot included 1,156 wait-family calls and 45 agent-spawn
  calls. These counts describe events, not unique user objectives.
- The two largest sessions each exceeded 1,500 tool calls; one contained 290
  wait-family calls and 14 compactions. Its 14 serialized compaction payloads
  totaled about 1.95 million characters, with a largest payload of about
  221 thousand characters.
- All 63 focused sessions carried the same approximately 17,920-character
  serialized base-instruction prefix. A high cached-input ratio suggests
  prefix reuse, while long-lived loops still accumulated substantial context,
  compaction, tool, and wait activity.
- Provider-reported cumulative token fields summed to roughly 1.039 billion
  across the focused snapshot, with a median near 2.77 million, p90 near 14.72
  million, and maximum near 226.10 million. These fields may double-count
  nested, forked, cached, or cumulative usage and are not billing evidence.

## Problem Register

### P-PROMPT-001 — Instruction growth lacks a portable layer contract

- Fact: dynamic-agent blueprints record instruction sources, but no common
  prompt contract binds layer purpose, method rationale, context budget,
  evaluation, privacy, and stopping together.
- Interpretation: repeated base instructions, task history, knowledge, and
  runtime feedback can accumulate or conflict across compactions.
- Impact: reduced instruction salience, larger context, harder attribution,
  and inconsistent generated-agent quality.
- Cause hypothesis: prompting is represented mainly as prose or source chains
  rather than an independently checked interface.
- Verification: validate a canonical contract and reject unordered, widening,
  content-bearing, or unbounded variants.
- Acceptance: `resolved-for-consumer-scope` when a discoverable checked
  contract and loop/dynamic-agent routing exist.

### P-PROMPT-002 — Methods can be combined without prerequisite or cost checks

- Fact: research methods have different assumptions, while local workflow
  contracts do not currently require activation evidence or interaction
  mitigation.
- Interpretation: examples, decomposition, reflection, sampling, search, and
  tools can be stacked even when failure signals, evaluators, or budgets are
  absent.
- Impact: correlated errors, evaluator bias, context growth, tool loops, and
  higher cost without measured quality gain.
- Verification: fixtures cover conditional method requirements and incompatible
  or high-risk compositions.
- Acceptance: `mitigated` when the catalog and checker fail closed on missing
  prerequisites and the knowledge page states residual limits.

### P-PROMPT-003 — Repeated activity can masquerade as progress

- Fact: focused sessions contained 1,156 wait-family calls, and individual
  large sessions contained hundreds of waits and multiple compactions.
- Fact: worktree completed state frequently diverged from runtime-active state.
- Interpretation: insufficiently bound stop/fingerprint/settlement instructions
  can amplify runtime limitations, although event counts alone do not prove
  prompt causality.
- Impact: latency, context growth, attention drift, resource retention, and
  ambiguous completion.
- Verification: require wait/revision/tool/compaction budgets, repeated
  fingerprint routing, and canonical completion evidence.
- Acceptance: `mitigated-for-contract-scope`; external runtime adoption remains
  pending.

### P-PROMPT-004 — Prompt-only controls cannot enforce operating truth

- Fact: a clean worktree example was created from a commit different from its
  expected Git base, and this task's original checkout had stale public
  lifecycle commentary.
- Interpretation: even strong instructions can be ignored, misapplied, or
  evaluated against stale state.
- Impact: work on the wrong baseline, false completion, unsafe retry, or wrong
  PR targeting.
- Verification: pair prompt references with deterministic Git/worktree
  preflight, exact target rereads, effect receipts, and settlement.
- Acceptance: `mitigated` when the contract forbids authority inference and
  requires external control refs; full resolution depends on runtime adoption.

### P-PROMPT-005 — Quality evidence and privacy boundaries are underspecified

- Fact: local session logs can contain user/model content and provider usage
  fields whose accounting semantics are not a reliable cost ledger.
- Interpretation: copying examples or traces into reusable knowledge can leak
  sensitive content, while unqualified token totals can mislead optimization.
- Impact: privacy exposure, false causal conclusions, benchmark overfit, and
  incorrect cost decisions.
- Verification: require content-retention booleans to remain false, revision-
  bound evaluation, population/method/limits, and non-compensatory dimensions.
- Acceptance: `resolved-for-tracked-artifact-scope`; runtime telemetry policy
  remains owned elsewhere.

## Facts, Interpretations, And Decisions

- Facts are the bounded counts and checker outcomes above.
- Interpretations connect those facts to prompt-quality risks and remain
  explicitly non-causal.
- Decision: add reusable knowledge, a report-only contract/checker, and routing
  rules; retain deterministic authority and lifecycle controls outside prompts.
- Decision: do not optimize prompts or change provider/runtime behavior in this
  slice.

## Conflicts And Unknowns

- Session populations are correlated and may include nested or forked work.
- Provider cumulative usage fields may not correspond to invoice semantics.
- Waits can be legitimate event-driven supervision; the audit did not classify
  every call.
- Worktree status divergence can reflect deliberate retention, stale comments,
  or missing lifecycle capability.
- Research gains and current provider recommendations are model- and task-
  specific.
- Open PRs `#88` and `#89` overlap indexes or adjacent governance. They require
  revalidation before integration but do not block isolated implementation.

## Impact And Priority

Priority is high for authority, Git-target, privacy, and uncertain-effect
controls because aggregate quality cannot compensate for those failures.
Context efficiency, waits, compactions, latency, and token use are important
secondary dimensions measured per accepted outcome, not optimized in isolation.

## Scope And Non-Scope

This repository can own portable knowledge, schemas, checkers, fixtures,
workflow routing, reports, and fitness integration. Provider model behavior,
Orca product lifecycle semantics, Codex telemetry implementation, hidden
reasoning, billing reconciliation, and automatic runtime enforcement remain
outside this change.

## Acceptance Matrix

| Problem        | Required evidence                                       | Target disposition                  |
| -------------- | ------------------------------------------------------- | ----------------------------------- |
| `P-PROMPT-001` | schema/example/checker plus routing and fitness         | resolved-for-consumer-scope         |
| `P-PROMPT-002` | method catalog and adversarial prerequisite tests       | mitigated                           |
| `P-PROMPT-003` | bounded stopping/fingerprint contract and tests         | mitigated-for-contract-scope        |
| `P-PROMPT-004` | authority-effect false and external-control refs/checks | mitigated                           |
| `P-PROMPT-005` | privacy rejection tests and qualified audit record      | resolved-for-tracked-artifact-scope |
