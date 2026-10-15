# Reusable Artifact Responsibility Card

## Identity

- Artifact ID: `<stable-id>`
- Version: `<version>`
- Status: `report_only`
- Base responsibility class: `<workflow|loop|loop_architecture_component|loop_architecture_composition|agent_profile|agent_architecture|agent_swarm|skill|plugin|hook|gate|contract_checker|knowledge_reference|dynamic_blueprint>`
- Specialization: `<optional-specialization>`
- Scope: `<framework|team|personal|unresolved>`
- Parent ref: `<exact-parent-ref-or-none>`
- Owner: `<durable-owner-ref>`
- Maintainer: `<maintenance-owner-ref>`
- Source revision: `<commit-or-package-revision>`

## Purpose And Outcome

- Purpose: `<one stable responsibility>`
- Expected outcome: `<observable reusable outcome>`
- Intended consumers: `<consumer refs>`
- Representative contexts: `<context refs or unavailable>`

## Responsibility Boundary

### Owns

- `<owned concern>`

### Must Not Own

- `<forbidden concern>`

## Source Membership And Interfaces

- Source members: `<repository-relative paths>`
- Generated views: `<generated refs or none>`
- Inputs: `<typed inputs>`
- Outputs: `<typed outputs>`
- Public interfaces: `<interface refs>`
- Dependencies: `<dependency refs>`
- Compatibility: `<versions, environments, or unavailable>`

## Component Bindings

- Workflow/loop: `<refs or not-applicable>`
- Agent architecture/profiles: `<refs or not-applicable>`
- Skills and prompt contracts: `<refs or not-applicable>`
- Knowledge and context: `<refs or not-applicable>`
- Memory policy: `<ref or not-applicable>`
- Tools and adapters: `<refs or not-applicable>`
- MCP bindings: `<refs or not-applicable>`
- Hooks and validation: `<refs or not-applicable>`

## Authority, Privacy, And Provenance

- Authority effect: `none`
- Separately owned effects: `<owner and contract refs>`
- Data classification: `<classification>`
- Privacy and retention: `<policy refs>`
- Source provenance: `<source refs, versions, digests>`
- Integrity: `<digest or unavailable>`

## Lifecycle And Recovery

- Activation trigger: `<trigger>`
- Budgets and stop conditions: `<bounds>`
- Failure classes: `<classes>`
- Recovery and fallback: `<procedure refs>`
- Validation and evaluation: `<checker, tests, datasets, reviewers>`
- Migration and rollback: `<refs>`
- Supersession and retirement: `<refs>`

## Reuse Evidence

- Evidence window: `<bounded window>`
- Accepted uses: `<refs or unavailable>`
- Failure and recovery observations: `<refs or unavailable>`
- Counterevidence: `<refs or none observed>`
- Known limitations: `<limitations>`
- Current disposition: `<composition-improvement disposition>`
- Next review trigger: `<date, version, failure, or usage trigger>`

## Evidence Classification

For every material field, classify evidence as `exact`, `derived`, `inferred`,
`conflicting`, or `unavailable`. Do not silently replace missing facts with a
default.

Use the machine-readable
[`reusable-artifact-responsibility-card/v1`](../schemas/reusable-artifact-responsibility-card.schema.json)
record when the card becomes a checker input. This Markdown template is a
human authoring aid and does not become a second schema owner.
