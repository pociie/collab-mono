# Phase 20: Reusable Skill And Tool Contract

- Phase ID: `loop-model-cli-phase-20-skill-tool-contract`
- Owner: `agent-capability-package-owner`
- Predecessor: `loop-model-cli-phase-10-responsibility-fence`
- Successor: `loop-model-cli-phase-30-portable-evidence`
- Authority effect: `none`

## Purpose And Entry Gate

Publish the minimum reusable Skill, report-only inspector profile, tool
manifest, portable request/report shapes, and deterministic checkers. Entry
requires the accepted Phase 10 responsibility fence and unchanged current CLI
capabilities.

## Owned Scope

- `artifacts/agents/agent-operation/skill/loop-operation-modeling-cli/**`;
- one registered `loop-operation-model-inspector` project profile;
- the operation package's tool manifest, schemas, examples, and checkers;
- the portable CLI knowledge reference and index entry.

## Execution And Completion

Use progressive disclosure: keep triggers and procedure in `SKILL.md`, detailed
commands and report semantics in one-level references, and executable facts in
the tool manifest. Register a specialist profile with advisory authority,
explicit evidence, stop conditions, and no source/acceptance/integration
authority. Complete when all references resolve and no profile or tool can
widen an assignment.

## Validation

- Skill `quick_validate.py` passes;
- tool manifest and portable example checker tests pass;
- agent composition catalog/profile validation passes;
- raw prompts, transcripts, credentials, absolute paths, mutable handles, and
  replayable approvals are absent.

## Retry, Blocker, Rollback, And Evidence

At most two distinct corrections are allowed. Missing executable capability is
recorded as `capability_unproven`, not compensated by instructions. Rollback
removes the new profile, authority-map entry, Skill, and operation artifacts as
one source-managed capability slice. Evidence includes checker output and the
exact artifact fingerprint.
