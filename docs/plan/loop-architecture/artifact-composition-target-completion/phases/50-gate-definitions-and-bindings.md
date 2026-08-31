# Phase 50: Gate Definitions And Bindings

## Owner And Goal

The Loop Architecture Agent context Gate catalog owns reusable policy meaning;
Loop and Workflow bindings own exact placement without creating authority.

## Outputs

- concrete definitions under `artifacts/agents/loop-architecture/gates/` for
  the eleven Gate identities in the architecture guide;
- context-local checker and adversarial tests without a new package contract;
- exact Loop-stage and Workflow-edge bindings;
- cross-checks that reject unknown definitions, subjects, transitions, owners,
  failure policies, or authority widening.

## Validation And Exit

Every guide Gate resolves to one concrete definition. Every active binding
resolves its definition and exact subject/transition. Evaluation, authority,
activation, acceptance, and postcondition evidence remain separate.
