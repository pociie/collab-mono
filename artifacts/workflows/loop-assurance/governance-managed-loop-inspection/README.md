# Governance-Managed Loop Inspection Workflow

This Workflow owns the inter-Loop execution order for assurance of one exact
reusable Loop revision. It does not make the inspection Loop responsible for
the whole Loop Architecture framework.

## Execution Order

The machine-readable order is the `loopNodes`, `edges`, `joins`, and
`convergence` graph in `workflow.json`:

```text
explicit target set
  -> loop-governance-management
  -> governance-baseline Gate
  -> loop-conformance-inspection for one exact target
  -> report-only conformance output
```

The management Loop owns applicability, control strength, exceptions, and
drift. The inspection Loop owns diagnosis of one exact target revision. Source
package rules remain with `artifacts/agent-loop/spec`; documentation checks
remain with the documentation surface; Skill and registry lifecycle checks
remain with the reusable-artifact lifecycle.

Framework-wide coverage is a set of Workflow instances over explicit target
refs. It is not a separate framework-inspection Loop, Agent Architecture, or
Gate. Repository fitness may invoke the Workflow adapter and aggregate its
receipts, but it cannot redefine the graph, Checker meaning, Gate policy, or
acceptance authority.

## Non-Effects

The descriptor does not execute Loops, grant authority, accept conformance,
repair a target, or prove runtime behavior. Runtime execution must bind exact
inputs and preserve each target, baseline, Checker, and output digest.
