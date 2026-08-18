# Governance Delegation Policy

## Bounded Agent Delegation

An agent governance delegate requires an external delegator, current authority
source and digest-bound delegation receipt. The receipt names the exact subject,
decision scope, maximum envelope, expiry, revocation route and evidence source.

This package permits only:

- enforcement: `report_only`;
- exposure: at most `shadow`;
- failure behavior: `fail_open`;
- effect: `none`;
- decision scope: residual-risk acceptance for the exact candidate.

The delegate may accept, reject or return the packet to the delegator. It may
not amend the authority policy, self-delegate, waive a structural failure,
activate a control, mutate provider state, install tooling, merge a branch or
approve a stronger envelope. Any such request is routed to the external
governance owner as a human or separately authoritative decision gate.

Delegation expires on candidate, policy, evidence-bundle or envelope drift and
on any explicit revocation. Approval retains all review limitations and does
not imply operational activation.
