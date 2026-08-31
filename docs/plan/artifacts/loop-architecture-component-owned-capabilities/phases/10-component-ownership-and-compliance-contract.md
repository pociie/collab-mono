# Phase 10: Component Ownership And Compliance Contract

Status: completed on 2026-08-26.

## Objective

Define the component as the smallest cohesive high-level owner of decision
responsibility, ports, local mechanisms, research trace, and conformance rules.

## Actions

1. extend the component descriptor with an exact `complianceRef`;
2. define one compliance descriptor per component;
3. require exact input, output, artifact-port, local-algorithm, evaluation, and
   refusal declarations;
4. keep authority, runtime state, provider effects, Agent roles, and Agent
   Swarm membership outside component-owned semantics.

## Exit Evidence

- schemas and negative tests reject missing compliance, cross-component
  algorithm ownership, package dependencies, and embedded runtime state;
- each component responsibility is navigable from its own directory.
