# Loop Architecture Control Plugin Operation Policy

## Capability Membership

This Plugin owns package membership, discovery metadata, host projection,
qualification, and lifecycle policy. A `required` capability is indispensable
to the package's cohesive purpose and its absence invalidates qualification. A
`conditional` capability is disclosed only for a matching work requirement.
Neither status creates a dependency from a native Artifact back to this Plugin
or causes a capability to be loaded or invoked automatically.

Native Skills, Components, Compositions, algorithms, and Tools retain their
meaning, contracts, and acceptance criteria at their original `artifacts/**`
paths. The Codex Skill is a thin router. Repository CLI Tools are reference-only
until separately selected by Tool Capability Resolution and effect admission.
Conformance inspection, governance-baseline management, operation modeling,
and Component, Composition, or algorithm validation are independently packaged
by `architecture/loop-architecture-assurance`; adding them here again is a
scope-overlap lifecycle trigger.

## Discovery And Use

1. Inspect only `plugin.md` front matter.
2. Load the descriptor for plausible candidates and reject negative cues.
3. Validate required-member closure and the package-local rubric.
4. Compare conditional members with the exact work requirement.
5. Load one selected native contract and runtime context at the last
   responsible moment.

If a task directly names a native Skill and packaging is immaterial, use the
native Skill without selecting this Plugin. If packaging is required but no
exact package is bound, use Plugin Capability Resolution. A selection result is
evidence only and never substitutes for Tool, effect, authority, acceptance,
or settlement decisions.

## Lifecycle And Runtime Boundary

Author, qualify, package, attest, distribute, materialize, admit, observe,
improve, update, rollback, deprecate, and retire operations are assessed by the
Artifact Plugin Lifecycle Management Loop. Any accepted source change produces
a new version and complete package-local requalification.

Mutable inventory, selection observations, lifecycle events, and improvement
hypotheses stay in the active `.collab/memory/**` namespace. Sanitized immutable
evidence may be published under `.collab/artifacts/**` by its work owner.
Prompts, transcripts, private reasoning, secrets, credentials, handles, and a
Plugin-local `generated/` directory are prohibited.

Invalidate qualification on native member or contract drift, membership or
discovery changes, host projection or Codex consumer-compatibility changes,
rubric changes, admission-policy changes, or mandatory validation failure.
Installation, enablement, authentication, and effective host policy remain
consumer-owned runtime facts. Roll back to the last qualified version or mark
the package unavailable; never widen capability use as fallback.
