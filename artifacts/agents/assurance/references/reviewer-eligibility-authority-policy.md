# Reviewer Eligibility Authority Policy

## Required Policy Content

An eligibility authority policy must be externally owned, versioned and bound
by digest. It declares:

- issuer identity class, delegation chain and permitted lenses;
- candidate and policy scopes in which issuance is allowed;
- competence evidence, freshness and minimum rubric coverage;
- authorship, implementation, mutation, organizational, incentive and
  conflict-of-interest disqualifiers;
- correlation disclosure and limitation rules;
- issuance expiry, revocation, recusal and re-issuance triggers;
- evidence source, audit and appeal routes.

For each reviewer and lens, the policy also selects assessment depth, coverage,
maximum calendar age, permitted limitation classes and event invalidation
rules from the [Reviewer Competence Evaluation Contract](../../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md).
It requires all activated hard-gate objectives and the five non-substitutable
competence dimensions. It must not infer them from a profile, model class,
successful Task, prior assignment count or self-attestation.

An Orca Orchestrator or an agent that completed implementation may request an
issuance Task, but completion does not make it the issuer. The receipt is valid
only when a separately bound `reviewer-eligibility-issuer` acts under a current
policy and is distinct from the target reviewer and implementation owner.

The policy may narrow an eligible reviewer to one lens and exact candidate. It
must not issue a general reviewer title, infer competence from model class, or
allow the issuer to decide the review outcome.

A structurally ready competence packet is evidence presented to the issuer. It
is not eligibility. Candidate, policy, catalog, knowledge projection, source
set, model, prompt contract, harness, dataset, runtime identity, assignment,
relevant project boundary or relationship changes require re-evaluation unless
the current authority policy explicitly proves equivalence and permits reuse.

Before issuance, the policy must also require a passing
`reviewer-pair-admission/v1` packet. That packet binds two distinct observed
runtime/Task/Dispatch chains, actual method/scenario execution, candidate
relationship evidence, and pair-level model/prompt/source/harness/dataset
comparisons. It does not replace the issuer's decision.

The policy owner and issuer authority evidence must name a trusted root,
policy version/content digest, delegation ref, permitted lenses and candidate
scope, validity, revocation status, and evidence refs. A signature or policy
digest proves integrity only under a consumer-selected root; it does not prove
that the signer owns reviewer-eligibility authority.
