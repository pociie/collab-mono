# EM5-G1 Dormant Communication Model Preparation

## Result

`PASS`

Chat Gateway now contains the dormant model-preparation foundation required by the later private
`communication` lane. The Gateway can translate bounded configured provider/auth material into a
credential-free Agent Runtime roster, obtain the canonical one-attempt decision, and retain the
selected private material behind a same-instance one-shot receipt.

This checkpoint does not make `communication` effective. Nothing calls the preparation use case
from prompt submission, no activation flag is defined or read, and no model client or stream is
created. EM5-G2 and EM5-G3 remain separate checkpoints.

## Implemented Boundary

The exact source slice contains five Gateway files:

- the Gateway-local inbound port surface aliases the Agent Runtime preparation contract and owns a
  private injection token;
- the runtime-mode composition bundle aliases the exact injected Agent Runtime owner singleton;
- the communication preparation use case snapshots and bounds transcript, provider, and auth
  material before producing a credential-free roster;
- a private slot bijection maps deterministically sorted configured providers to
  `provider:slot:1..32` and reverse-validates the returned owner decision;
- focused application and composition tests prove the dormant contract and singleton identity.

The application use case depends only on Gateway-local inbound and domain contracts. It does not
import Agent Runtime implementation/composition, adapters, workspace services, model clients, or
submission workflow code.

## Private Selection Contract

- Only authenticated OpenAI API-key configuration is eligible in this first communication slice.
- API keys and optional organization/base URL values must be non-empty where required,
  trim-stable, control-free, and UTF-8 bounded.
- An endpoint must be consistent across provider and auth material, use HTTPS, contain no user
  information, and avoid localhost or a non-global IP literal.
- Special-use IPv4 and IPv6 literals, including private, loopback, link-local, shared, benchmark,
  documentation, multicast, reserved, translation, 6to4, unique-local, and site-local ranges, fail
  closed. Representative global IPv4 and IPv6 literals remain eligible.
- Configured IDs, credentials, endpoints, organizations, paths, and request values never enter the
  Agent Runtime roster or outward ready/unavailable result.
- A ready result exposes only the value-free owner decision and an empty frozen receipt. Private
  material is held in an instance-owned `WeakMap`.
- Claiming requires the same preparation instance and a frozen runtime-route session. The receipt
  is deleted before the synchronous callback, so copies, cross-instance claims, replay,
  re-entrancy, and callback throws cannot reuse the authority.

## Remediation Trail

The first root architecture run found direct feature-package imports from the application use case,
a composition import from its application test, and unnamed `Pick`/`Omit` contracts. The final
slice routes through the Gateway-local inbound port, uses deterministic local test doubles, and
uses named contracts; root fitness then passed.

The first adversarial security review reproduced non-global endpoint admission for `100.64/10`,
`198.18/15`, `224/4`, and `fec0::/10`. The final slice replaced the incomplete local-range denylist
with explicit global-address admission and added boundary regressions for all covered special-use
classes.

## Independent Reviews

| Review                     | Task ID             | Verdict                                 |
| -------------------------- | ------------------- | --------------------------------------- |
| Final architecture review  | `task_f08f1b699356` | `PASS-EM5-G1-DORMANT-MODEL-PREPARATION` |
| Final adversarial security | `task_5bdbcfc0f971` | `PASS-EM5-G1-SECURITY`                  |

Both reviewers inspected the exact final five-file slice against commit `844054c` and made no
repository changes. The earlier security `RETURN` remains part of the evidence trail.

## Validation

- focused Gateway acceptance: 2 files, 28 tests passed;
- full Gateway suite: 285 files, 1,174 tests passed;
- Gateway typecheck, lint, and build passed;
- root typecheck and architecture fitness passed;
- exact touched-file Prettier and `git diff --check` passed;
- forbidden activation/import and private-value scans passed.

## Next Executable Slice

EM5-G2 may now implement a dormant direct-execution collaboration that consumes an already
committed communication profile, the G1 preparation result, a bound runtime-route session, and one
model invocation allowance. It must remain unwired from production submission and must prove
success, model failure, cancellation, continuation, zero-forbidden-call, and exactly-once cleanup
behavior.

Effective `communication`, the private flag, workspace-independent live execution, other modes,
workspace-less `development_open`, public mode fields, and workflow observation UI remain inactive
until their later checkpoints pass.
