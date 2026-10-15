# Artifact Plugin And Agent Agency Project Structure

## Decision

`artifacts/plugins/**` is the reusable packaging, host-projection,
execution-profile, lifecycle, supply-chain, and observability family for exact
native capability references and stable package-owned external-surface
profiles. A Plugin does not become the semantic catalog for Skills or Tools:

- a Skill remains owned by the narrowest Agent or Loop that owns its procedure;
- a deterministic Tool remains with the Artifact that owns its transformation
  or validation contract;
- Tool Capability Resolution selects the least sufficient concrete Tool;
- stable provider capability profiles may be package-owned while credentials,
  sessions, live availability, raw provider state, and product adapters remain
  outside the Plugin;
- runtime capability, instruction, authority, and effect admission remain
  separate decisions.

Plugin selection therefore means “this qualified package may contribute
capability candidates,” not “its members are loaded, callable, admitted,
successful, accepted, or promoted.”

## Canonical Project Structure

```text
artifacts/plugins/
  README.md
  <domain>/<plugin-id>/
    .codex-plugin/plugin.json        Codex host projection when supported
    README.md                        package-local operating guide
    plugin.md                        low-cost discovery front matter
    artifact-plugin.json             provider-neutral descriptor
    artifact-plugin.schema.json      package-owned descriptor schema
    plugin-use-rubric.json           use, evaluation, improvement, retirement
    plugin-operation-policy.md       lifecycle and runtime-output boundary
    skills/<projection>/SKILL.md     thin host routing Skill
    scripts/                         package-local validation only
    .mcp.json                        only when an MCP adapter is packaged
    .app.json                        only when an App adapter is packaged
    assets/                          optional projection assets

artifacts/agent-loop/management/artifact-plugin-lifecycle/
  loop.yaml                          portfolio operation, not package semantics
  rubrics/plugin-boundary-timing.rubric.json
  schemas/, examples/, scripts/      report-only operation validation

governance/artifacts/artifact-plugin-fitness.mjs
                                     repository-wide shape and checker fan-in
```

The provider-neutral `artifact-plugin.json` is the source descriptor. Host
manifests are projections and must state which capability kinds they actually
expose and which remain reference-only. A repository script listed as a Tool
does not become a Codex-native Tool merely because a Codex manifest exists.

Each descriptor also owns a `consumerCompatibility` declaration. Its repository
identity remains `<domain>/<plugin-id>`, while the Codex manifest name remains
`<plugin-id>`; package, discovery-front-matter, and manifest versions align
exactly. Current source-tree packages are `repository_bound`, so SDK and App
Server consumers must bind repository root, repository revision, current Plugin
installation state, and effective host policy. SDK/App Server support describes
host-runtime integration, not a promise that experimental Plugin-management
RPC is stable or required.

An external Codex application's adapter or composition root owns process
startup, App Server initialization, authentication, settings, approvals, and
runtime receipts. Product domain modules, product Plugin Catalogs, and Tool
runtimes do not parse Artifact Plugin descriptors or manifest files directly.
The repository validates that separation through
`governance/artifacts/codex-plugin-consumer-compatibility-fitness.mjs`; the full
package contract is defined locally in
`artifacts/plugins/codex-consumer-compatibility.md`.

Current packages cover Loop Architecture control and assurance, Harbor Artifact
improvement, workspace-agent operations, source collaboration, and container
build delivery. Each package has its own descriptor schema, rubric, lifecycle
policy, Checker, and tests. Codex exposes thin routing Skills; repository Tools
remain reference-only until a validated adapter and runtime admission make one
callable. Product-domain truth, native Loop semantics, Tool selection, and
runtime effects remain outside each Plugin.

## Plugin Resolution Algorithm

For one consumer responsibility:

1. bind the exact requirement, consumer, environment, protected constraints,
   output, failure, invalidation, and acceptance facts;
2. discover `plugin.md` front matter within the bounded package root without
   treating directory presence as availability;
3. disclose `artifact-plugin.json` only for plausible candidates, then validate
   descriptor shape, native owner/member closure, consumer compatibility,
   host-projection honesty, execution profiles, supply-chain declarations,
   lifecycle, and observability;
4. compare compatible candidates by requirement coverage and structural cost;
5. select the smallest compatible Plugin or retain native direct refs when
   packaging adds no net value;
6. materialize a host projection only for an admitted host/environment;
7. resolve an exact Tool independently through Tool Capability Resolution;
8. pass capability, instruction, authority, effect, and acceptance admission
   separately;
9. record selected, loaded, callable, invoked, succeeded, and accepted stages
   as distinct observations; and
10. re-resolve after member, descriptor, host, environment, policy, evidence,
    or failure-fingerprint change.

Unknown compatibility, provenance, or admission facts produce
`require_context` or `hold`. They never fall back to unrestricted execution.

## Operation And Execution Environment

Each package owns its versioned use rubric and lifecycle policy. Portfolio
discovery, collision checks, qualification evidence binding, update,
deprecation, rollback, retirement, and reconciliation are operated by the
report-only
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`.
Authoring, extension, split, and merge candidates first pass that Loop's
management-owned boundary-timing rubric; the rubric determines timing but does
not replace package-local contracts or authorize a source transition.

Every Plugin declares maximum execution profiles along independent axes:

| Axis           | Required distinction                                                              |
| -------------- | --------------------------------------------------------------------------------- |
| host/isolation | host-managed, isolated process/container, optional WASI component, or unavailable |
| filesystem     | none, repository read-only, repository-scoped write, or host policy               |
| network        | none, allowlisted, or host policy                                                 |
| process        | none, declared commands only, or host policy                                      |
| secrets        | runtime injection only; never tracked source                                      |
| admission      | separate capability and effect policy refs                                        |

Runtime policy may narrow a profile but cannot widen it. A materialization
receipt binds the selected Plugin version, member digests, host/environment,
projection, and policy revisions. Source-tree reuse is the baseline;
content-addressed OCI distribution is optional. SLSA-compatible provenance
and an SPDX projection may be added when distribution risk warrants them.

## Agent As An Execution Subject

An Agent is more than a prompt role or topology vertex. A reusable
`agent-profile/v3` and later point to a colocated `*.agency.json` Agency Envelope:

```text
artifacts/agents/<context>/
  agents/<agent-id>.yaml
  agents/<agent-id>.agency.json
  agents/<agent-id>.persona.json
  architectures/<architecture>.json
```

The profile owns stable responsibility and output. The Agency Envelope owns
one bounded objective/output subject, self-directed method judgment, evidence,
dissent, limitations, accountability, and material-change signaling. It does
not own planning, capability selection, delegation, validation, acceptance, or
settlement structure and never grants authority or effects.

`agent-profile/v4` adds the orthogonal Persona contract. The Persona Envelope shapes
goal-conditioned stance, communication, epistemic/collaboration posture,
correction, and drift behavior inside effective Agency; it is not identity or
expertise. Domain meaning is not a second stable Agent field. The
[Requirement Context Handoff Meta Loop](../../artifacts/agent-loop/meta/requirement-context-handoff/contract.md)
resolves concern-specific Ubiquitous Language for the current sender and
receiver, and its Gate holds semantic consumption until translation and
acknowledgement are complete. This applies to direct software-Agent messages,
multi-Agent execution, and human-Agent HITL without selecting a coordination
pattern.

## Dynamic Agent, Architecture, And Swarm

The four forms preserve one execution subject across different scopes:

| Form                       | Reusable expression                                                                                                             | Runtime boundary                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Agent Profile v4           | stable responsibility/output, bounded objective subject, and goal-conditioned Persona                                           | no live task, domain lock, or worker                                                                    |
| Dynamic Agent Blueprint v3 | task objective subject, Persona, exact requirement-context decision ref, bounded authority/capability envelope, and Plugin refs | sanitized immutable runtime-artifact bundle; mutable assignment stays in workspace-local runtime memory |
| Agent Architecture v3      | static responsibility topology and objective-subject role IDs without semantic-context policy                                   | provider-neutral role topology                                                                          |
| Agent Swarm v3             | bounded role eligibility, dispatch, concurrency, agreement, stop, settlement, and subject-role preservation                     | dynamic membership/capacity policy; no live worker identity                                             |

Planning, iteration, capability resolution, delegation topology, dispatch,
semantic context, transport, validation, acceptance, and effects remain
separate contracts. A composition may join their exact decisions for one task
without copying those responsibilities into Agency, Architecture, or Swarm.

## Rubrics

Plugin qualification uses the selected package's local
`plugin-use-rubric.json`. Boundary authoring and restructuring use the separate
management-owned timing rubric. The following failures are non-compensatory:

- native owner closure or host-projection dishonesty;
- untyped Tool input/output or unresolved Tool selection owner;
- MCP trust/authorization/effect collapse;
- secret, prompt, transcript, private-reasoning, or runtime-handle leakage;
- undeclared execution-environment access;
- implicit capability, authority, effect, or acceptance widening; and
- high-cardinality or semantically misleading observability.

Agent Agency qualification uses `agent-agency-quality-rubric/v2`. Mandatory
criteria include exact objective/output identity, responsibility–subject
alignment, self-direction without a closed method/action menu,
Agency–authority separation, unknown/dissent/goal-drift signaling,
evidence/limitation quality, protected constraints, independent validation,
external acceptance, and outcome settlement evidence. Planning, Tool, Plugin,
delegation, and capacity observations stay with their native owners.

A scalar weighted score cannot compensate for either rubric's mandatory
failure. Comparative evidence is considered only after mandatory criteria pass.

## Metrics And Combined Meaning

Plugin instruments use low-cardinality dimensions such as Plugin ID/version,
capability kind, stage, disposition, failure class, and host profile. Exact
task, run, worktree, path, commit, digest, prompt, or person identities stay in
access-controlled trace/log evidence, not metric labels.

Required Plugin observations distinguish:

- resolution duration and selection disposition;
- native component validation;
- materialization/load/callability/admission;
- invocation outcome, fallback, and drift; and
- accepted-outcome coverage only when an exact invocation-to-outcome join
  exists.

Agent Agency observations include objective terminal disposition, validated
Agent-authored decisions, goal-drift and dissent signals, evidence/limitation
findings, subject replacement, validator rejection, protected regressions, and
outcome settlement. Requirement-context translation and acknowledgement use
the separate Meta Loop rubric and metric namespace.

Interpret them jointly:

- accepted outcome + protected constraints + low avoidable intervention +
  complete settlement indicates healthy bounded Agency;
- low intervention alone may indicate autonomy or silent failure;
- successful Tool calls + low accepted-outcome coverage indicates activity
  without goal alignment;
- repeated subject replacement plus poor evidence/limitation quality indicates
  a weak responsibility/output contract or suppressed Agent judgment;
- high throughput + unsettled resources is unsafe, not productive; and
- low intervention is valuable only when validation, accepted outcomes, and
  protected constraints do not regress.

## Interoperability Inputs

The design uses these external standards as inputs rather than claiming full
runtime conformance:

- Agent Skills for portable Skill discovery and progressive disclosure;
- MCP for typed remote capability discovery and separate authorization;
- A2A for the distinction among discoverable Agent metadata, stateful Task,
  Message, Artifact, and opaque internal execution;
- OpenTelemetry Metrics and semantic conventions for stable instruments and
  low-cardinality attributes;
- SLSA, SPDX, and OCI for provenance, bill of materials, verification, and
  optional content-addressed distribution; and
- NIST AI RMF for explicit human/AI roles, responsibility, and oversight.

These standards do not grant project authority, acceptance, or runtime
availability.

## Validation

```sh
node governance/artifacts/codex-plugin-consumer-compatibility-fitness.mjs
node governance/artifacts/test-codex-plugin-consumer-compatibility-fitness.mjs
node governance/artifacts/artifact-plugin-fitness.mjs
node artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/check_plugin_boundary_assessment.cjs
node artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/test_check_plugin_boundary_assessment.cjs
node artifacts/agents/spec/scripts/check_agent_spec.cjs
python3 -m unittest artifacts/agents/spec/agency/scripts/test_resolve_agent_agency.py
node --test artifacts/agents/spec/dynamic-agent-composition/scripts/test_check_dynamic_agent_blueprint.cjs
node artifacts/agent-swarms/spec/scripts/check_agent_swarms.cjs
```

Repository Plugin fitness discovers and runs every package-local Checker and
test plus consumer compatibility, management, and task-relative resolution
checks. Host-specific runtime validation is additional. For a Codex package,
run the Plugin validator against the exact package root and probe the selected
SDK or App Server host before relying on current installation state.
