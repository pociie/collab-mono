# Harbor Adapter Qualification Contract

## Purpose

`framework-capability-qualification/v1` records whether the pinned Harbor
adapter composition can safely support a later Engineering Workset phase.
It binds provider documentation to locally reproduced task packaging,
sandbox, verifier, reward, model, evidence, privacy, and deletion behavior.

The record is report-only. It does not install a repository-wide runtime,
adopt Harbor, select a model for product execution, authorize cost, start a
large Workset, accept an Artifact change, or grant phase, ownership,
instruction-admission, settlement, or effect authority.

## Owned Meaning

This unit owns:

- the closed qualification rubric and non-compensatory reducer;
- version and installation-record digest bindings for observed tools;
- sanitized trial observations bound to one inert task digest;
- exact model and reasoning-effort observations;
- environment-specific limitations and conditional capability activation;
- framework need/defer decisions for the selected phase;
- tracked privacy and run-private cleanup assertions; and
- a typed `blocked`, `require_context`, or `qualified_report_only`
  disposition.

It does not own private prompts, hidden oracle bodies, credentials,
trajectories, mutable job state, provider accounts, framework adapters, Workset
tasks, model-judge calibration, framework promotion, or repository integration.

## Evaluation Order

```text
exact phase + rubric + tool versions
  -> inert task digest
  -> candidate and verifier environment observations
  -> independent reward criteria and raw private result
  -> repeatability
  -> exact model and reasoning-effort trials
  -> output collection
  -> privacy scan and run-private deletion
  -> independent claim review
  -> report-only disposition
```

Every activated criterion must be `supported`. A `failed` activated
criterion is `blocked`; an `unavailable`, `partial`, or `pending`
activated criterion is `require_context`. Criteria whose declared activation
condition is false remain visible but do not affect the current disposition.
This is especially important for provider-specific network isolation: a local
Docker limitation cannot be averaged away or generalized to another sandbox.

Independent review is a required final criterion. The executor may produce a
sanitized record, but may not turn its own claims into
`qualified_report_only`.

Before a Codex model trial, the provider adapter also applies
`credential-mechanism-preflight/`. It selects exactly one non-secret mechanism
class, rejects a present-but-empty API key, verifies readable recognized
`auth.json` metadata when selected, and requires a digest-bound inert
initialization probe. The receipt contains no credential value and is
invalidated by an auth-environment revision change.

`environment-platform-preflight/` separately binds the task-image digest,
observed manifest platforms, host platform, requested target, and explicit
native or qualified-emulation path. Missing manifest evidence, a missing
target manifest, or unqualified cross-platform execution stops before Harbor
environment construction.

`environment-network-policy-preflight/` separately binds every effective task,
Agent, verifier, and step policy to the version- and configuration-bound
provider capability observation. A restricted policy with unobserved or
missing enforcement stops before environment construction or model-token
spend. Enabling Harbor egress control or selecting another provider creates a
changed fingerprint and requires a fresh observation; the adapter never
silently weakens `no-network` or `allowlist` to `public`.

## Harbor And Reward Kit Mapping

| Qualification evidence | Harbor / Reward Kit surface             | Constraint                                                             |
| ---------------------- | --------------------------------------- | ---------------------------------------------------------------------- |
| task materialization   | Harbor task package                     | exact schema and task digest                                           |
| candidate isolation    | disposable Harbor environment           | repository host remains outside the candidate                          |
| protected verifier     | separate verifier environment           | hidden files never enter the candidate workspace                       |
| criterion detail       | Reward Kit `reward-details.json`        | raw file remains run-private; tracked record stores only a digest      |
| primary reward         | Reward Kit `all-pass`                   | protected failures cannot be compensated                               |
| diagnostic reward      | separate weighted aggregate             | observation only                                                       |
| model trial            | Harbor installed-agent result           | exact model, effort, usage, latency, exception form                    |
| cleanup                | Harbor delete plus local reconciliation | no task, trajectory, credential, container, or runtime handle retained |

## Current Qualification

The Phase 10 example reproduces Harbor 0.22.0, Reward Kit 0.2.0, Codex
0.150.1, and `gpt-5.6-luna` at `low` and `medium`. It deliberately
remains `require_context` until an independent reviewer accepts the
capability and limitation claims.

The local macOS Docker provider rejected `no-network` because it could not
enforce that policy. The bounded trial therefore used public container
networking and records network isolation as unavailable and inactive for this
inert qualification. A Workset requiring network isolation must activate that
criterion and select a provider that proves enforcement.

Inspect AI and OpenEvals are deferred for the Phase 10 pilot because no
remaining minimum requirement requires them. A need for calibrated external
scorers, evaluator disagreement, or user-simulation specialization reopens
their qualification; deferral is not a claim that Harbor replaces them.

## Privacy And Evidence

Tracked qualification records may contain versions, digests, normalized
rewards, usage, cost, latency, exception classes, and limitation codes. They
must not contain:

- prompt or private-reasoning bodies;
- credentials, authentication payloads, or account identifiers;
- hidden-oracle content or canary values;
- raw model output or trajectories;
- absolute temporary paths, container handles, or job handles.

The checker scans the complete record recursively. Raw Harbor and Reward Kit
results remain run-private until their sanitized digests are projected and are
then deleted.

## Files And Validation

- `vocabularies/framework-qualification-rubric.json` defines the closed
  criterion set;
- `schemas/framework-capability-qualification.schema.json` defines the
  portable record shape;
- `examples/harbor-rewardkit-luna.phase-10.example.json` contains the
  sanitized local observation;
- `scripts/check_framework_capability_qualification.py` validates exact
  bindings, reducer behavior, privacy, and cleanup;
- `scripts/test_framework_capability_qualification.py` covers positive and
  adversarial mutations.

```sh
python3 artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor/qualification/scripts/check_framework_capability_qualification.py \
  artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor/qualification/examples/harbor-rewardkit-luna.phase-10.example.json \
  --repo-root .

python3 artifacts/agent-loop/assessment/engineering-workset-simulation/adapters/harbor/qualification/scripts/test_framework_capability_qualification.py
```
