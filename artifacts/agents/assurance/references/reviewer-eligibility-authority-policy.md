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

An Orca Orchestrator or an agent that completed implementation may request an
issuance Task, but completion does not make it the issuer. The receipt is valid
only when a separately bound `reviewer-eligibility-issuer` acts under a current
policy and is distinct from the target reviewer and implementation owner.

The policy may narrow an eligible reviewer to one lens and exact candidate. It
must not issue a general reviewer title, infer competence from model class, or
allow the issuer to decide the review outcome.
