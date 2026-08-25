# Reusable Artifact Lifecycle Operation Protocol

## Evidence Flow

```text
request + exact inventory
  -> deterministic artifact shortlist
  -> parallel bounded evidence packets
       context | knowledge | memory metadata | local Skill/tool | external surface
  -> non-compensatory lifecycle assessment
  -> optional generator + independent validator
  -> report-only lifecycle disposition
```

The flow is pipeline plus fan-out/fan-in. Activate only branches needed by the
request. A specialist owns its evidence packet; the coordinator owns ordering;
the assessor owns the advisory synthesis; an independent validator checks the
frozen candidate. None owns acceptance, installation, effects, integration,
promotion, or retirement.

## Rubric Packet

For every material criterion record:

- criterion id and layer;
- `pass`, `fail`, `unavailable`, or `observed` result;
- exact source ref, revision, digest, and evidence classification;
- counterevidence, conflict, limitation, and refresh trigger;
- owner and next action when failed or unavailable.

Evaluate mandatory before qualifying, qualifying before comparative, and keep
observational metrics separate. Do not emit weights, totals, averages,
ratings, confidence-as-authority, or popularity-as-reuse.

## Context And Knowledge

Start with descriptors. Materialize a responsibility card or source body only
for selected ids and within the declared item budget. Keep protected
constraints visible in the intake and final packet. Preserve source claims,
conflicts, freshness, omissions, and derivations; a retrieval match is not
truth or instruction admission.

## Workspace Memory

Use metadata-only inventory. Preserve source worktree and namespace. Do not
merge peer memory into the active root, copy private content into tracked
artifacts, or infer completion from memory, Git, Orca, or file state. Shared
publication requires its separate sanitization and fitness path.

## External Qualification

Create one capability-gap record before discovery. For each external candidate
bind publisher, maintainer, license, version, digest, package/endpoint,
protocol, dependencies, install/update mechanism, filesystem/network/secret/
disclosure/effect surface, authorization, pre-read, receipt, read-back,
idempotency, cancellation, timeout, retry, failure, fallback, drift, outage,
rollback, and retirement evidence.

Registry presence, a valid Skill format, an available tool name, or protocol
compatibility is discovery evidence only. Qualification does not install,
connect, authenticate, invoke, approve, accept, or promote.

## Generator-Validator

Use internal construction only after reuse, composition, improvement,
adoption, and wrapping are addressed. Freeze the generated candidate and
digest before independent validation. The validator checks the exact output
contract, mandatory gates, representative and adversarial fixtures, rollback,
and lifecycle owner. A green checker is not owner acceptance.
