# Phase 1F Readiness Decision

> Current-state note (2026-08-10): this is the retained activation-time
> readiness contract. Source exists at immutable commit
> `5509ea10d6582917d5f1440530224d788cdfcb9b`; canonical delivery lifecycle
> reconciliation is governed by
> [Phase 1F Lifecycle Ledger Reconciliation And Delivery](../work-orders/phase-1f-lifecycle-ledger-reconciliation-and-delivery.md).

## Decision Identity

- Status: `historical_activation_gate_delivery_reconciliation_pending`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate id: `phase1f-capability-owner-hard-safety-decision-policy`
- Work order:
  [Phase 1F Capability-Owner And Hard-Safety Decision Policy](../work-orders/phase-1f-capability-owner-hard-safety-decision-policy.md)
- Dependency:
  [Phase 1E Capability-Request Derivation Delivery](../delivery/phase-1e-capability-request-derivation-policy-delivery.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Execution profile digest (current accepted/exercised profile document):
  `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`
- Historical Phase 1E accepted profile digest:
  `sha256:55bbe077c23e1f16855cb58624c6be010045a610e51dfc0163c5cfb2c5466147`
- Candidate source base: `69141091e0e83eb9c276f98e3455e8531903e7bd`
- Clean child implementation base: none; after publication and fresh E4, create
  a child worktree at the exact accepted documentation commit with unrelated
  `runtime-context-discovery` changes absent
- Restart decision digest: none; record from that immutable publication
- Phase 1F work-order/readiness digest: none; record from that immutable
  publication
- Fresh immutable candidate revision: none; publication and commit must precede
  review
- Required evidence tier: `E4`
- Implementation authority: `none`

## Dependency And Candidate Decision

Phase 1E is delivered and independently validated: 141 focused tests, Agent
Runtime typecheck/1,231 tests, Gateway 1,160 tests, corpus 31 and parity 12 with
zero issues, root typecheck/fitness, commit `6914109`, and zero active claims.
Canonical history is E4 `195`; capsule base/context-curator dispatch `197`;
capsule acceptance `199`; claim acquisition `200`; validation `204`; transfer
`205`; commit delivery `207`; release `208`; projection reconciliation `209`;
successor fan-out `210`; lanes `211`/`212`; documentation-only fan-in `213`.
The fan-in orders Phase 1F only and grants no implementation authority.

| Requirement                   | Candidate decision                                                               |
| ----------------------------- | -------------------------------------------------------------------------------- |
| normalized request identity   | retain `sliceRef`, `boundedOutcomeRef`, request ref, and capability              |
| owner bijection and causality | exact compound identity plus request/derivation causal refs                      |
| authority requirement         | exactly `not_required` or `required`; positive ref only for required allow paths |
| hard-safety coverage          | owner-required subset exactly; all nine ids supported overall                    |
| safety assessment             | satisfied, not applicable, violated, or explicitly unresolved                    |
| deterministic precedence      | block, approval, context, degraded, allow; safety never widens owner policy      |
| decision vocabulary           | exactly five outcomes                                                            |
| three-state compatibility     | allow→allowed, degraded→degraded, block→denied only                              |
| unresolved preservation       | context/approval never project to `RoutingCapabilityDecision`                    |
| evidence and result safety    | request/owner/safety attribution; deep frozen; zero runtime effect               |
| catalog boundary              | report-only/read-only JSON; no domain import or runtime loading                  |
| implementation boundary       | private policy, private barrel, focused test only                                |

## Exact Shape And Privacy Narrowing

This section is the authoritative bounded correction to the work order's
shorthand field lists. The top-level input owns `sliceRef` and
`boundedOutcomeRef`. Each dense
`requestFacts` item has exactly `requestRef`, `derivationRef`, and `request`,
where `request` is one unchanged `RoutingCapabilityRequest`; the wrapper does
not repeat or flatten the nested request fields.

Owner `requiredActionRefs` is an optional property that is present and
non-empty only for `allow_degraded`, `require_context`, or `require_approval`;
it is absent for `allow` and `block`. Safety `unresolvedOutcome` and
`requiredActionRefs` are optional properties that appear together, with a
non-empty action list, only when `assessment` is `unresolved`; both are absent
for `satisfied`, `not_applicable`, and `violated`. An empty array never stands
in for a forbidden optional property.

Exact input/output validation also rejects additional properties named
`reason`, `reasons`, `rationale`, `analysis`, `thinking`, `chainOfThought`,
`prompt`, `promptExcerpt`, `modelOutput`, `rawEvidence`, or `content`. Typed
errors expose only a closed error code, never echo rejected values, and no
Phase 1F policy result, test receipt, log, trace, or validation report persists
raw or private-reasoning material.

## Exact Proposed Scope

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-owner-hard-safety-decision-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-owner-hard-safety-decision-policy.test.ts
```

The work order freezes all 16 capabilities; all nine supported floors; exact
request, owner, and safety fact shapes; conditional positive authority; owner-
required floor subsets; compound causality; owner policy/decision refs;
precedence; evidence attribution; five-state results; and three-state
projection boundaries. Every output retains
`authoritySource: capability_owner_policy`, `authorityEffect: none`, and
`runtimeEffect: none`. The current accepted/exercised profile supplies shared
operations with no override.

## Effect Boundary And Retained Blockers

Public/package surfaces, runtime reachability, schemas, SQLite, projections,
catalogs, manifests, Gateway, Conversation, application, adapters, composition,
provider/model, modes, patterns, evidence policy, effective envelopes, tools,
dispatch, external action, and session control remain unchanged.

All ten parity activation blockers remain retained by reference to Phase 1E
delivery and the report-only parity contract. Phase 1F resolves none for
runtime activation.

## Fresh E4 Contract

A fresh independent validator reviews the complete immutable publication
revision and returns `ACCEPTED`, `NARROWED`, or `REJECTED`. It verifies:

1. current profile digest, historical digest distinction, and no override;
2. exact three paths and no cross-boundary effect;
3. 16 capabilities, nine supported floors, exact owner-required subsets, and
   five outcomes;
4. compound request-owner bijection/causality and owner policy/decision refs;
5. both authority requirements and conditional positive-authority rules;
6. safety assessment, unresolved choice/action evidence, and non-widening
   precedence;
7. request/owner/safety attribution, three-state mapping, and unresolved
   non-projection;
8. deterministic deep-frozen zero-effect output, catalog non-import, the full
   validation ladder, and ten retained blockers.

No binding, assignment, claim, checkpoint, source write, acceptance,
integration, commit, delivery, release, runtime activation, capability, or
human authority exists. E4 may authorize only the explicit activation
checkpoint; implementation never starts implicitly.

The 2026-08-10 pre-publication restart review returned `NARROWED`. It is
planning evidence only because it reviewed an uncommitted mixed working tree;
it grants no authority and cannot replace the required review of a clean exact
revision. That review requires the separate restart decision, Phase 1F
work-order/readiness, and execution-profile digests, dedicated implementation
base, and fresh immutable candidate revision above.

The complete commands are frozen in the restart decision's
`Validation And Acceptance` section. Phase 1F may run them only from the clean
child base after fresh E4 and explicit activation; the present mixed worktree
is documentation evidence only.

## Stop Or Narrow

Stop or narrow on a stale profile/base, historical/current digest collapse,
identity or causality mismatch, invalid authority ref, wrong safety subset,
inferred authority, weakened denial/safety, missing unresolved evidence,
collapsed outcome, catalog/runtime import, mutable/partial result, fourth path,
repeated profile prose, or failed validation.
