# Instruction Ingress Provenance Hardening: Problem

## Document Metadata

- Report status: `candidate-accepted-delivery-blocked-external`
- Plan revision: `3`
- Observation date: `2026-08-14`
- Evidence basis: repository snapshot at
  `0ea01a5c2facf02db00a4d0696e52d34a42b0d29` /
  `6325f75a63b68fe47d955720c52272c9e9c69675`, accepted candidate and
  validation at `21022c84c40db09f2a347883f20202609287ace0` /
  `ef1204a7b73f057360512552353d2a08920c913c`, plus dated read-only PR
  observations
- Investigation scope: instruction ingress provenance, six-mode admission,
  session/objective lifecycle, privacy, validation, delivery, and settlement
- Owner: `owner:instruction-ingress-coordinator`
- Recovery checkpoint: `checkpoint:phase10-authority-scope-fork-r1`
- Recovery branch: `judangs/instruction-ingress-provenance-hardening-r1`
- Accepted candidate commit:
  `21022c84c40db09f2a347883f20202609287ace0`
- Accepted candidate tree: `ef1204a7b73f057360512552353d2a08920c913c`
- Independent validation: `validation:phase20-exact-candidate-accept-r1`
- Selected plan:
  [Instruction Ingress Provenance Hardening Roadmap](../../plan/agent-operation/instruction-ingress-provenance-hardening/00-roadmap.md)
- Runtime state boundary:
  `.collab/memory/instruction-ingress-provenance-hardening/`
- Control strength: `report_only`

This report is a dated repository assessment. It does not represent current
Run/Task/Dispatch state, accept a candidate, grant authority, or promote a
runtime control.

## Summary

The selected rejected predecessor binds an instruction ID, revision, and
content digest but not a typed, causal record of who introduced it, for what
purpose, through which channel, or under which authority. Consequently,
structurally valid supplied evidence at that base can describe the selected
instruction while remaining unable to distinguish a fresh user objective from
a replay, a coordinator assignment from user authority, a validator finding
from a correction grant, or a session handoff from ownership transfer.

Three predecessor candidates attempted to harden adjacent evidence, lifecycle,
and privacy rules. All three are explicitly rejected. A fresh bounded successor
has now implemented the provenance boundary and passed independent exact-tree
validation at `21022c84c40db09f2a347883f20202609287ace0` /
`ef1204a7b73f057360512552353d2a08920c913c`: 87 of 87 current tests, 63 of 63
frozen v1 compatibility tests, and 39 of 39 independent adversarial checks.

The latest 2026-08-14 direct user request is fresh HITL selecting and
authorizing one bounded successor through plan/report, package-local
implementation and correction, tests, commits, independent validation, push,
and one Draft PR. It does not
retroactively accept or authorize the rejected candidates or their stale Run,
and it denies merge, retarget, runtime promotion, destructive recovery, fenced
paths, and PR #88/#89/#90 mutation.

Delivery is now blocked by a separate owner-contract fact. The activated branch
flow requires ordinary work to start from the accepted remote `integration`
commit on an `agent/<slug>` branch and target `integration`. PR #88 remains an
open Draft and owns a contribution required by this package. The accepted local
recovery branch cannot be stacked, retargeted, or published as though it had a
compliant integration base. This is tracked as `P-IIP-010`, not as a technical
candidate rejection.

The expected state is a content-free portable provenance chain that binds
typed actor, purpose, channel, causal lineage, authority request/grant/scope,
lifecycle/objective revision, disposition, privacy classification, and source
evidence. It must compose with admission without becoming authority, preserve
legacy evidence honestly, pass synthetic shadow replay and independent
validation, and remain report-only until separate runtime promotion.

## Investigation Method And Evidence Boundary

The investigation used:

- the selected six-mode roadmap and Phase 1 contract;
- the current instruction execution admission README, schema, checker, tests,
  and candidate Git history;
- worktree lifecycle, Active Work Change Impact, branch operation, session
  handoff/resume, work history/recovery, runtime work-session, and engineering
  decision contracts;
- `docs/operations/agent-workflow.md` and `docs/report/README.md`;
- read-only GitHub observations for PR #88, PR #89, and PR #90.

The Git history proves commit/tree identity and ancestry, not why an
independent reviewer rejected each candidate. The user request supplies the
three rejected dispositions. Detailed old validator material is usable only
when available as sanitized, digest-bound evidence; this report does not invent
missing findings from terminal history.

The PR observations are dated snapshots, not delivery authority. The report
contains no raw prompts, transcripts, credentials, private reasoning, local
absolute paths, live runtime handles, or replayable approvals. Portable actor,
session, Run, Task, Dispatch, finding, and decision identifiers are synthetic.

## Immutable Candidate History

| Candidate ID            | Commit                                     | Tree                                       | Fact                                                   | Does not prove                                             |
| ----------------------- | ------------------------------------------ | ------------------------------------------ | ------------------------------------------------------ | ---------------------------------------------------------- |
| `candidate:rejected-01` | `5ae793efb071a6a5fe0b38c93983f2f7f2094265` | `d97e4c6eeda069de8d757ec4dd859269ce8d6078` | first admission candidate, rejected                    | exact validator rationale or authority to retry            |
| `candidate:rejected-02` | `f19f58983aac2e87f094a0dc97b7fd24142d0c27` | `dd22ddecba018f92085de9040275669b3b956bb7` | second candidate, rejected                             | acceptance of its evidence hardening                       |
| `candidate:rejected-03` | `0ea01a5c2facf02db00a4d0696e52d34a42b0d29` | `6325f75a63b68fe47d955720c52272c9e9c69675` | third candidate, rejected and immutable successor base | retroactive authorization, validation, or runtime adoption |

The stale prior execution lineage is labeled
`run:rejected-series-stale`. It is preserved read-only. The successor must use
a fresh Run/objective/recovery epoch and may use the stale lineage only as
bounded historical evidence.

## Rejected Plan-Scope Projection

The first plan projection was committed at
`265cc7e90c1c30ad6384613a6918272f62d756ff` /
`c3eee4310f49be3a3ad601cc03d2bff17f8bfd5d`. Independent review rejected it as
`P0-AUTH-SCOPE-001` because it treated the initial docs-only writer assignment
as the limit of the broader direct-user decision. Two validator resources were
stopped but remained retained, so their release could not be inferred and the
original Task Root became read-only.

The safe recovery is a forward correction from
`checkpoint:phase10-authority-scope-fork-r1` on branch
`judangs/instruction-ingress-provenance-hardening-r1`. The rejected plan commit,
its validation disposition, and its retained resources remain history; none is
rewritten, imported as current state, or reported as settled by the fork.

## Problem Inventory

P-IIP-001 through P-IIP-009 below record the selected-base failure conditions.
Their dispositions state the accepted successor's bounded result; they are not
claims that the original evidence was always safe or that runtime enforcement
now exists.

### P-IIP-001 — Instruction identity lacks ingress provenance

- Trigger: any v1 packet identifies only `instructionId`, `revision`, and
  `contentDigest`.
- Observed evidence: the selected-base v1 schema has no actor, purpose, channel,
  causal source, ingress disposition, or source-authority binding under
  `instruction`.
- Impact: equal content digests can conceal materially different origins and
  permissions; admission cannot prove which instruction is current.
- Cause hypothesis: the contract optimized for content-free correlation but
  stopped at identity/digest rather than provenance.
- Validation: require a typed causal ingress chain and adversarial cases for
  fresh, stale, replayed, superseded, and contradictory sources.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-002 — Actor, purpose, channel, and authority can be conflated

- Trigger: a coordinator, worker, validator, runtime adapter, or human message
  is treated as equivalent because all can supply packet fields.
- Observed evidence: evidence origins and binding roles describe correlations,
  but no instruction-level envelope states actor kind, purpose, channel, and
  exact authority request/grant/scope together.
- Impact: coordination may be mistaken for user intent; a role label or
  transport may appear to grant source, validation, acceptance, session,
  integration, or external-effect authority.
- Cause hypothesis: assignment/evidence ownership was hardened without a
  first-class ingress boundary.
- Validation: closed type matrices and negative authority-inheritance tests.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-003 — Session pause/resume and coordinator handoff lack instruction causality

- Trigger: a session action or new coordinator continues work from a message,
  terminal, capsule, continuation token, or old Run observation.
- Observed evidence: `sessionControl` binds action/revisions/owner authority,
  but the selected instruction does not bind the pause/resume or handoff causal
  chain. The handoff owner contract requires seal, acceptance, claim transfer,
  revalidation, and resume as separate facts.
- Impact: stale claims or earlier authority may be reused; resumed work can run
  under a different objective or target without an admission failure.
- Cause hypothesis: session control and instruction selection are adjacent but
  unjoined contracts.
- Validation: valid/stale pause-resume and complete/incomplete handoff replays.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-004 — Findings and HITL decisions are not purpose-safe

- Trigger: a validator finding requests correction, or a historical/replayed
  user decision appears in the evidence index.
- Observed evidence: validator and authority evidence exist, but the packet
  cannot type a finding as non-authorizing input or distinguish a fresh scoped
  HITL decision from replayed intent at instruction ingress.
- Impact: validator output can be treated as writer authorization; an old user
  message can appear to authorize a new attempt or broader effect.
- Cause hypothesis: evidence role compatibility does not express instruction
  purpose, decision freshness, revocation, or causal scope.
- Validation: finding-without-grant, fresh-HITL, stale/replayed-HITL, and
  out-of-scope decision fixtures.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-005 — Objective change, checkpoint, and rollback do not fence admission

- Trigger: a material request changes scope, ownership, dependencies,
  acceptance, contract, or contribution validity during active work.
- Observed evidence: change-impact and recovery contracts require pause,
  owner acknowledgement, checkpoint, fresh HITL, invalidation, safe recovery,
  and a new epoch, but admission does not bind those events to the selected
  instruction's provenance.
- Impact: dependent fan-in may resume against old intent; rollback may be
  mistaken for history rewrite or a correction retry.
- Cause hypothesis: plan/phase transition evidence is modeled more deeply than
  objective/instruction transition evidence.
- Validation: material change, partial acknowledgement, stale checkpoint,
  restore/fork, and invalidated-validation scenarios.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-006 — Stale Run evidence can be mistaken for current execution state

- Trigger: successor work starts from the third rejected commit while the old
  Run remains inspectable.
- Observed evidence: Git state is reusable, but Run/Task/Dispatch/session facts
  are separate and the old Run is stale. No current authority permits its
  mutation or retroactive adoption.
- Impact: old completion, release, authority, or assignment evidence can be
  imported into the new successor and bypass fresh admission/settlement.
- Cause hypothesis: immutable source continuity is easy to conflate with
  runtime lifecycle continuity.
- Validation: stale-run replay must be `replay_only`/not current and a new Run
  must bind a new objective and recovery epoch.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-007 — Portable privacy scanning has named false-negative classes

- Trigger: prohibited content is placed inside an otherwise allowed string or
  under an unrecognized alias/encoding.
- Observed evidence: the selected-base checker rejects known absolute paths,
  provider-ID patterns, secret patterns, and forbidden key names. It cannot
  prove that arbitrary permitted IDs/refs are content-free and has no explicit
  privacy classification/payload-policy requirement at ingress.
- Impact: raw prompt fragments, high-cardinality content, encoded or fragmented
  secret-shaped data, new provider handle families, or replayable authority may
  pass a structurally valid packet.
- Cause hypothesis: regex detection is used as the primary privacy signal
  rather than defense in depth behind a closed content-free contract.
- Validation: sanitized false-negative fixtures, explicit classification and
  payload policy, closed fields, and bounded detector claims.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate.

### P-IIP-008 — Parallel PR and delivery boundaries can invalidate the slice

- Trigger: the correction edits paths concurrently owned by PR #89 or PR #90,
  or delivery infers a base/target from Orca lineage.
- Observed evidence: PR #89 and PR #90 both touch shared owner/index/fitness
  paths; PR #90 owns the prompt-engineering contract and `docs/report/README.md`.
  Revision 2 selected a stack on PR #88 while the recovery branch began at a
  later rejected commit; revision 3 rejects that delivery path.
- Impact: semantic conflicts, duplicate ownership, wrong-base PRs, or hidden
  target drift can invalidate independent validation.
- Cause hypothesis: the old plan fenced PR #89 before PR #90 existed.
- Validation: fresh provider read-back, sorted path digests, exact intersection
  checks, and the integration-based delivery target in P-IIP-010.
- Disposition: `resolved-for-local-candidate-scope`; delivery settlement remains
  blocked by P-IIP-010.

### P-IIP-009 — Report-only evidence can be mistaken for runtime promotion

- Trigger: a new checker returns a positive candidate decision or all shadow
  fixtures pass.
- Observed evidence: the existing package states `authorityEffect: none` and
  `acceptedAsEvidence: false`; no runtime adapter or promotion decision exists
  in this scope.
- Impact: repository validation could be described as execution enforcement,
  admission authority, or runtime protection it does not provide.
- Cause hypothesis: positive evidence language can collapse candidate,
  acceptance, integration, and activation states.
- Validation: output/status assertions, explicit promotion non-scope, and
  negative tests preventing effects.
- Disposition: `resolved-for-report-only-consumer-scope` at the accepted exact
  candidate; runtime promotion remains excluded.

### P-IIP-010 — The selected stacked delivery conflicts with the active branch owner contract

- Trigger: Phase 40 attempts to push the recovery branch or open the revision-2
  stacked pull request over PR #88.
- Observed evidence: branch-operation governance and the activated GitHub
  integration-flow reference require ordinary work to start from the exact
  accepted remote `integration` commit, use an ordinary-work branch pattern,
  and target `integration`. PR #88 was observed `OPEN` and `Draft` at
  `agent/ai-execution-mode-operation@2b7c20cc5a01ca4f16f1e92400c35ef5c42f57a7`
  over
  `integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`.
- Impact: stacking or retargeting the current recovery branch would conceal its
  true base and import non-delivery ancestry. Projecting before PR #88 settles
  would either duplicate its owned contribution or omit a required dependency.
- Cause hypothesis: revision 2 froze the predecessor-branch stack before
  reconciling the later activated integration-flow owner contract.
- Validation: require provider proof that PR #88 merged, refresh
  `origin/integration`, prove containment, create a fresh Task Root and
  `agent/instruction-ingress-provenance-hardening` branch from that exact
  commit, project only accepted owned blobs, and independently validate the
  exact new tree before one Draft PR to `integration`.
- Disposition: `confirmed-blocked-external`.

## Facts, Interpretations, And Decisions

| Kind           | Statement                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Fact           | The third rejected commit/tree is the exact clean base of a new parentless Task Root.                                     |
| Fact           | The v1 instruction record has identity/revision/digest but no typed ingress provenance.                                   |
| Fact           | PR #88 was observed open/draft at its frozen head; PR #89 and PR #90 were observed open/draft with shared path ownership. |
| Interpretation | The repeated evidence hardening corrected downstream joins while leaving the ingress source/authority join under-modeled. |
| Interpretation | The current privacy scanner is valuable defense in depth but cannot establish a content-free guarantee by itself.         |
| Decision       | Preserve all rejected candidates and the stale Run; start one fresh successor plan and new runtime lineage.               |
| Decision       | Prefer an additive provenance-aware admission revision and keep legacy evidence explicitly provenance-unverified.         |
| Decision       | Keep the correction package-local, fence all PR #89/#90 paths, and require independent shadow validation.                 |
| Decision       | Keep repository controls report-only; runtime promotion is a separate lifecycle and authority decision.                   |
| Decision       | Treat the direct-user scope and each narrower phase/worker assignment as distinct evidence.                               |
| Fact           | The successor candidate at `21022c84` / `ef1204a7` passed 87/87 current, 63/63 frozen v1, and 39/39 adversarial checks.   |
| Fact           | PR #88 remains an open Draft over `integration`; the accepted local candidate is unpushed and has no pull request.        |
| Decision       | Block Phase 40 until PR #88 merges and refreshed `origin/integration` contains its accepted contribution.                 |
| Decision       | After wake, project owned blobs onto a fresh `agent/` branch from exact integration and target `integration`.             |

## Conflicts And Unknowns

- Exact sanitized validator finding records for every rejection may be
  unavailable. This blocks claims about detailed historical rationale but does
  not block direct analysis of the selected base.
- PR heads, bases, permissions, and path sets are mutable. Historical snapshots
  support planning only; every execution/delivery phase must reread them.
- The final additive schema/version shape is selected in Phase 10 after direct
  compatibility review. Silent v1 reinterpretation is not allowed.
- No finite privacy detector proves absence of all secrets. Acceptance is
  limited to a content-free schema/policy plus named adversarial classes and
  explicit residual risk.
- Runtime adapter behavior and enforcement are unknown/not implemented in this
  slice and cannot be inferred from checker results.
- PR #88 merge timing and the exact future `origin/integration` head are
  external and mutable. The accepted local candidate remains reachable while
  Phase 40 is blocked.

## Impact And Priority

- Safety/authority: Tier 0; current provenance gaps can misattribute user or
  effect authority.
- Privacy/evidence integrity: Tier 0; portable packets must not contain private
  or replayable content.
- Correctness/recoverability: Tier 1; stale resume, objective change, and
  rollback must remain causal and reversible.
- Compatibility/reviewability: Tier 1/2; legacy evidence and parallel PR
  ownership must remain explicit.
- Delivery speed: Tier 3 and subordinate to the preceding controls.

## Scope And Non-Scope

The successor may change only the selected plan/report documents and the
instruction execution admission package with its focused synthetic
fixtures/tests and package documentation. The earlier Phase 0 writer assignment
changed only the seven plan/report documents; that assignment did not narrow the
user's authorization for later gated phases.

The successor does not own PR #88/#89/#90 mutation, their fenced paths,
prompt-engineering quality, team-work assignment, product/runtime/provider
adapters, retarget, merge, deployment, hard enforcement, stale Run mutation,
destructive recovery, or retirement.

## Acceptance Criteria

| Problem   | Evidence required for bounded resolution                                                         |
| --------- | ------------------------------------------------------------------------------------------------ |
| P-IIP-001 | typed causal ingress chain and fresh/stale/replay tests                                          |
| P-IIP-002 | closed actor/purpose/channel/authority matrix and non-inheritance checks                         |
| P-IIP-003 | pause/resume and sealed-handoff replay with claim/authority freshness                            |
| P-IIP-004 | validator-finding and fresh/stale HITL scenarios with separate grants                            |
| P-IIP-005 | objective-change impact/checkpoint/rollback scenarios and invalidation evidence                  |
| P-IIP-006 | stale Run preservation plus new Run/objective/recovery-epoch evidence                            |
| P-IIP-007 | named false-negative fixtures, explicit privacy policy, and bounded detector claim               |
| P-IIP-008 | zero path intersection, exact integration target, provider read-back, and settlement             |
| P-IIP-009 | report-only outputs, no runtime effect, and separate promotion gate                              |
| P-IIP-010 | PR #88 merge/containment, fresh integration branch, blob projection, and exact-tree revalidation |

P-IIP-001 through P-IIP-009 are resolved for the bounded report-only repository
consumer scope by the independently accepted exact candidate. P-IIP-010 is
`blocked_external`, so delivery is not resolved. Runtime enforcement remains
`pending-runtime-adoption` until separately authorized and implemented.
