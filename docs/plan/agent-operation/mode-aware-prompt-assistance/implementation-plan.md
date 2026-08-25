# Mode-Aware Prompt Assistance Implementation Plan

Status: implemented and structurally validated on 2026-08-24.

## Selected Outcome

Replace the fixed eight-facet How-enrichment design as the preferred prompt
support path with a report-only, minimum-authority meta-loop that compiles one
mode-specific reasoning envelope after the six-mode decision and before prompt
materialization.

## Owner And Scope

- owner domain: agent responsibility and instruction quality;
- add `mode-reasoning-assistance-contract` with mode profiles, context lenses,
  rubric profiles, metrics, schema, example, checker, and tests;
- add one reusable `mode-aware-prompt-assistance` operation and local skill;
- add reusable knowledge and registry entries;
- update the Prompt Engineering Contract to prefer the new envelope;
- retain `prompt-how-context/v1` as a report-only legacy compatibility source.

No runtime adapter, mode transition, model selection, tool grant, effect,
acceptance, or deletion of the legacy package is in scope.

## Compatibility

The new contract has a new identity and does not change the legacy schema.
Existing consumers may continue to read `prompt-how-context/v1`; new consumers
should use `mode-reasoning-envelope/v1`. A future legacy retirement requires
consumer-closure, migration, rollback, and separate owner acceptance.

## Validation

- run the focused example checker and unit tests;
- run loop package fitness and loop registry/link checks;
- run `npm run fitness` because shared governance registries are touched.

## Stop And Rollback

Stop if the selected mode catalog cannot be bound without changing its
semantics, if the new contract would grant mode/effect authority, or if it
requires raw prompts, transcripts, private reasoning, or durable inferred user
profiles. Rollback is removal of only the new package/operation/knowledge
registration plus restoration of the small compatibility edits; the legacy
contract remains intact throughout.

## Completion Record

- added the preferred `mode-reasoning-envelope/v1` contract, six profiles,
  context lenses, rubric/metric catalogs, legacy mapping, schema, example,
  checker, and 17 deterministic tests;
- added the report-only operation, local skill, protocol reference, knowledge
  page, core six-mode/multi-turn bindings, prompt-contract compatibility, and
  discovery/architecture/checker registrations;
- regenerated documentation, operation-order, artifact portfolio, semantic
  graph, evolution candidate, shadow report, runtime-parity binding, and final
  evaluation projections after their source digests changed;
- focused package, skill, knowledge, registry, documentation-surface, RSI, and
  central Loop fitness passed; and
- `npm run fitness` passed under the repository-pinned Node `22.22.0`.

Three pre-existing Loop registry warnings remain for unrelated local skills
that are not named in the registry. No legacy How-context consumer was
retired, no runtime behavior was activated, and no effect authority changed.
