# Harbor Environment Network Policy Preflight

This provider-specific preflight binds all effective task, Agent, verifier,
and multi-step network policies to one version- and configuration-bound Harbor
environment capability observation before environment construction or model
token spend.

Public-only tasks are qualified without claiming restricted-network support.
`no-network` and `allowlist` requests require an observed provider capability;
an unavailable observation yields `require_context`, while an observed missing
capability yields `hold`. A run that changes policy between phases also
requires observed dynamic-policy support. A changed egress-control setting,
provider, or adapter version requires a new capability observation and a
changed execution fingerprint.

The algorithm does not silently rewrite a task policy. Its next action is
either to admit environment construction, observe capabilities, enable and
re-observe the exact Harbor egress-control configuration, or select a capable
provider. The result grants no execution, phase, reward, acceptance, or source
authority.

The rule follows Harbor's provider contract: an environment must enforce a
requested restricted-network policy or reject it. Provider-specific mechanics
remain here rather than in Loop Architecture.
