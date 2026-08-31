# Work Coordination Promotion Readiness Contract

## Purpose

This contract defines report-only evidence for deciding whether a deterministic
work-coordination graph may be considered for stronger operational use. It
separates canonical snapshot assembly, collection completeness, overflow,
recovery, shadow outcomes, independent review and governance acceptance.

No valid packet activates an adapter, dispatches work, mutates a plan, writes a
worktree, promotes a candidate or declares completion.

## Canonical Source Bundle

`work-coordination-canonical-source-bundle/v1` is a closed, portable input to a
pure adapter. It binds:

- source packet, target HEAD, governing contract, event cursor, collection
  contract and collector revisions;
- canonical node, precedence, conflict, propagation and convergence
  collections;
- status, source refs, covered node ids and missing node ids for each
  collection;
- focus, objective and candidate ids plus capacity;
- explicit maximum nodes, edges, groups, group members and pairwise projection.

The bundle contains normalized facts, not raw provider output. Provider-specific
collectors own discovery and translation before this boundary. The canonical
adapter owns only closed validation, normalization, completeness admission,
overflow accounting and graph-snapshot assembly.

## Collector Manifest Set

`work-coordination-collector-manifest-set/v1` binds the exact target and
collection contract to one unambiguous owner manifest per required collection.
Every manifest declares `complete_or_unknown`, exact source-revision binding,
closed-node-set coverage, all four non-complete statuses, observation-id
deduplication, changed-fingerprint retry, monotonic cursor rebuild, raw-output
exclusion and no effect authority.

Missing or duplicate collection owners and any weaker policy return
`revise_collector_manifest`. A ready manifest proves only that the proposed
adapter responsibility is well formed; it does not prove a live collection was
complete.

## Complete-Or-Unknown Collection

Collection status is one of `complete`, `partial`, `unknown`, `stale` or
`unavailable`.

`complete` requires:

- at least one source evidence ref;
- no missing node ids;
- node collection coverage equal to the node set;
- precedence, conflict and propagation coverage equal to the node set selected
  by the collection contract;
- convergence evidence bound to the same source revision;
- every referenced node and edge retained for ordinary graph validation.

Any non-complete status, incomplete coverage or declared missing node returns
`collection_incomplete` and no graph snapshot. It is forbidden to replace
unknown facts with an empty edge array. Conservative extra conflicts remain
distinguishable from complete collection and require source causes.

## Overflow Policy

The adapter calculates and reports:

- node count;
- precedence and propagation edge counts;
- conflict group count;
- maximum conflict-group members;
- required pairwise conflict projection count.

It compares those values with the bundle's revision-bound limits before graph
analysis. Any exceeded limit returns `overflow`, preserves bounded counts and
finding codes, emits no snapshot and cannot propose a candidate wave. A UI-only
projection may summarize hidden edges separately, but UI truncation never
changes canonical counts or graph semantics.

Limits are safety and resource boundaries, not performance targets. Increasing a
limit requires measured corpus evidence and the same review/acceptance route.

## Adapter Report

`canonical-graph-snapshot-adapter-report/v1` returns:

- `snapshot_ready`, `collection_incomplete`, `overflow` or
  `invalid_source_bundle`;
- normalized source-bundle and optional graph-snapshot digests;
- per-collection status and incomplete collection kinds;
- overflow counts, limits and exceeded dimensions;
- finding codes;
- optional normalized graph snapshot only for `snapshot_ready`;
- `authorityEffect: none` and `acceptedAsEvidence: false`.

Structural failure is sanitized and never reflects rejected provider content.
Permutation of equivalent source collections must preserve the report.

## Shadow Review

`work-coordination-promotion-review/v1` binds an exact candidate commit/tree and
contains reviewed shadow cases. Each case records predicted and observed
conflict pairs, predicted and observed completion, label status and a safe source
ref.

The deterministic review computes:

- observed conflicts missing from predictions;
- predicted completion contradicted by observed non-completion;
- unknown or unreviewed labels;
- per-case and aggregate hard-failure counts.

Any conflict false negative or false completion returns `revise_candidate`.
Unknown labels return `require_evidence`. Conservative false positives are
advisory and cannot compensate for a hard failure.

## Recovery Evidence

The packet binds one recovery runbook plus required, passed and failed scenario
ids and a drill digest. Required scenarios include source collection failure,
target/contract drift, contradictory observation, overflow, stale assignment,
unknown external outcome and intended/operational divergence.

Missing or failed required scenarios prevent independent review readiness. A
runbook document alone is not drill evidence.

The deterministic drill runner injects all required failures across the
canonical adapter, tool boundary and graph convergence kernel. Its receipt is
`deterministic_component_drill` evidence and explicitly reports
`productionIncidentRecoveryProven: false`. It validates represented containment,
not a live provider incident, operator response or production recovery SLO.

## Independent Review

The `work-coordination-promotion-review/v1` fields below are retained for
historical replay and shadow/recovery diagnostics. Their `relationship` label
and scalar control strength cannot satisfy the corrected assurance gate. A new
candidate must additionally pass the
[Assurance And Control Transition Contract](../../assessment/engineering-gate/assurance-control-transition/contract.md).

The required lenses are `safety` and `architecture`. Each review binds:

- distinct reviewer ref;
- `independent` relationship to the implementation owner;
- exact candidate commit and tree;
- `accepted`, `accepted_with_limitations`, `revise`, `rejected` or `pending`;
- finding ids and evidence ref.

Both lenses must be present, independently eligible, distinct and accepted for
the exact candidate, policy and evidence bundle. Eligibility records bind
authorship, mutation, organization, authority, interest, competence and
model/prompt/source/harness/dataset correlation evidence. Implementation-owner
validation, agent self-review, a boolean relationship, test success or a generic
approval cannot satisfy this gate.

## Governance Acceptance

The v1 governance record binds the same candidate, owner, evidence ref,
decision, accepted control strength, limitations, rollback triggers and
expiry/review triggers. Its historical scalar strengths were:

1. `report_only`;
2. `shadow_observation`;
3. `operator_advisory`;
4. `cooperative_gate`;
5. `hard_gate`.

The scalar list mixes evidence exposure with enforcement consequence and is no
longer promotion-capable. The corrected contract uses an enforcement maximum,
an exposure maximum and an explicit failure-mode allowlist. Governance
acceptance records the maximum permitted profile; runtime activation remains a
separate effect and plan.

## Decision Order

1. Fail structural validation as `invalid_review_packet`.
2. Reject shadow false negatives, false completion, failed recovery or a review
   rejection/revision as `revise_candidate`.
3. Route unknown shadow labels or incomplete recovery as `require_evidence`.
4. Route missing, pending, non-independent or candidate-mismatched v1 reviews as
   `require_independent_review`.
5. Route a structurally complete v1 packet as `require_assurance_transition`;
   it cannot prove reviewer eligibility or a corrected control profile.
6. Evaluate eligibility, exact review, governance authority and activation only
   through the corrected assurance/control-transition packet.
7. Report desired/installed/observed convergence without activating any effect.

Hard findings are non-compensable. Latency, utilization, false-positive rate or
operator preference cannot override them.

## Privacy And Provenance

Tracked bundles and packets allow safe ids, digests, revisions, typed states,
counts and opaque evidence refs. They exclude prompt bodies, transcripts, raw
provider output, credentials, absolute paths, mutable runtime handles, private
reasoning and replayable approvals.

## Promotion And Rollback

The initial implementation remains report-only. Stronger use requires an exact
committed candidate, complete adapter manifests and collector contract tests,
sanitized shadow evidence, recovery drills, independent review, explicit
governance acceptance, a valid assurance/control-transition packet and a
separate runtime activation plan.

Rollback fences new effects, lowers the accepted strength, preserves canonical
records and review evidence, reconciles unknown outcomes and rebuilds from
current sources. It never edits evidence to make a candidate pass.

## Relationships

- [Work Coordination Graph Contract](work-coordination-graph-contract.md)
- [Work Coordination Tool Boundary Contract](work-coordination-tool-boundary-contract.md)
- [Tool Adapter And Procedural Extension Contract](../../execution-preparation/tool-capability-resolution/tool-adapter/contract.md)
- [Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
- [Worktree Lifecycle And Recovery Contract](../shared-worktree-coordination/worktree-lifecycle-recovery-contract.md)
- [Promotion Review Protocol](../active-work-change-impact/references/work-coordination-promotion-review-protocol.md)
- [Recovery Runbook](../active-work-change-impact/references/work-coordination-recovery-runbook.md)
- [Assurance And Control Transition Contract](../../assessment/engineering-gate/assurance-control-transition/contract.md)
