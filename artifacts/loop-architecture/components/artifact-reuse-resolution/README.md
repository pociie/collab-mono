# Artifact Reuse Resolution

## Responsibility

Cover each prompt-derived functional concern with the smallest compatible set
of qualified reusable artifacts and preserve uncovered concerns as explicit
construction or capability gaps.

## Owned Capability

- `component.json`: work request, route, distributed candidate projection, and
  reuse-plan ports;
- `compliance/requirements.json`: coverage, qualification, fallback, and
  non-authority rules;
- `research/artifact-reuse-resolution.research.json`: source facts mapped to
  implementation requirements and exact cases;
- `algorithms/artifact-reuse-resolution/`: deterministic Python resolver,
  schemas, cases, and tests.

## Does Not Own

The functional meaning of a Loop, Workflow, Gate, Agent, Swarm, Plugin, Skill,
Tool, MCP, knowledge item, or external fact; live discovery; provider
availability; construction effects; or acceptance.

## Candidate Projection Boundary

The component does not scan the repository or maintain a unit catalog. A
runtime adapter discovers descriptors below the family roots declared by the
composition, runs each owning family's checker, and supplies a normalized
`artifact-candidate-projection/v1`. The resolver combines that projection with
the prompt-derived concerns and route decision. Repository presence alone must
not be normalized as `available` or `qualified`.

A Plugin candidate is supplied by the report-only
`artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml`
after front-matter discovery and package-local rubric application. It is
normalized only after the package-local Checker validates required membership,
native owner closure, honest host exposure, execution profiles, and runtime-
output boundaries. Plugin selection exposes capability refs but creates no
consumer binding; the exact Tool remains a separate Tool Capability Resolution
decision.

Package authoring, version qualification, portfolio collision handling,
extension, update, improvement, deprecation, retirement, rollback, and drift
reconciliation belong to
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`. This
Component consumes qualified package evidence for task-relative reuse; it does
not own Plugin inventory, package policy, or lifecycle transitions.
