# Mastra Loop Runtime Readiness Review V1

## Review Identity

- Plan ref: `docs/plan/agent-runtime/mastra-loop-runtime/00-roadmap.md`
- Contract version: `plan-execution-readiness/v2`
- Reviewer: independent Loop Architecture mapper
- Review mode: report-only
- Review path: full
- Decision: `blocked`

## Evidence

- Canonical source revision:
  `e275132e141090c987e49428dc4086b2f943f068`
- Document validation: Prettier passed for the roadmap and phase plan.
- Readiness analyzer: six roadmap warnings and nine phase warnings.
- Runtime observation: the default shell used Node `24.16.0` and npm `11.13.0`,
  outside the repository's Node `>=22.22 <23` and npm `10.x` contract.

## Blocking Findings

1. The draft treated `individual` as a reusable configuration layer. The
   committed scope contract requires `framework -> team -> personal template ->
runtime individual assignment`; identity and live handles remain private to
   the runtime assignment.
2. The draft mixed the target `/chat` generator/validator behavior with the
   implementation workflow. The implementation needs an exact read-only
   contribution, single-writer integration, and independent-validation
   topology.
3. The active slice, context capsules, evidence ledger, tool preflight,
   validation ladder, correction policy, completion contract, and runtime
   ownership binding were not complete.
4. A compatible Node/npm toolchain and an exact `@mastra/core@1.79.0`
   Workflow/RequestContext smoke result were missing.

## Accepted Findings

- Keep the explicit application-owned `while` loop as the only continuation
  owner.
- Keep Mastra limited to one metadata-only delegated model step.
- Keep prompt bodies, replies, transcripts, credentials, private reasoning,
  identity, and provider handles outside Mastra state.
- Keep one root source writer; read-only research and independent review do not
  create parallel writer claims.
- A single vertical phase is proportional if its exact boundary and readiness
  evidence are fixed.

## Required Correction And Wake Condition

Revise the roadmap and phase once to adopt the canonical scope hierarchy,
separate implementation and product-runtime architectures, add the missing
readiness contracts, and record compatible tool/API preflight. Rerun Prettier,
the readiness analyzer, and a full independent review. No source implementation
is admitted by this V1 review.
