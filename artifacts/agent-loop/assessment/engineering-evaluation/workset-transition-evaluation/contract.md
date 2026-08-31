# Transition-Perspective Engineering Workset

This evaluation unit tests a user task as a sequence of observable execution
shapes rather than as one expected mode label. Each native scenario retains a
private prompt reference and digest, document and operating topology, multiple
evaluation perspectives, responsibility expectations, and deterministic
inputs for the owning Loop Architecture algorithms.

The scenario files are independent units under `fixtures/scenarios/`. A
generated coverage report is a discovery view only and owns no scenario
meaning.

## Required observations

- initial and effective six-mode decisions, including nested segments;
- material-change reassessment and earliest affected owner;
- transition between `none`, `architecture_only`, and
  `architecture_and_swarm` execution shapes;
- Workflow, Architecture, Swarm, and settlement responsibility changes;
- selected, prohibited, and unnecessary responsibilities;
- user-intent, requirement, design, validation, operation, and relevant
  maintenance, security, or cost perspectives;
- typed holds when a transition is unnecessary, incompatible, or unsettled.
- exact binding from task-level criteria to the existing native reward profile;
  transition details refine existing routing, Workflow, Architecture, Swarm,
  context-adaptation, settlement, and efficiency criteria in the Workset
  Terminal Reward profile instead of creating a second reward authority;
- an in-flight requirement scope decision and Context Resolution decision when
  the scenario changes the active requirement or consumer Projection.

The evaluator compares only observable decision summaries. It stores no raw
prompt, transcript, private reasoning, credential, provider handle, or live
worker state. A passing scenario establishes deterministic conformance only;
it does not prove a live Harbor trial, Artifact reuse, transition execution,
acceptance, or source effect.

For an in-flight scenario, the checker first classifies phase-local,
plan-wide, successor, current-and-successor, separate-workstream, or unresolved
document scope. It then binds that exact decision digest into Context
Resolution, checks protected/new/retained claim coverage and qualified example
selection, and only then evaluates routing and execution-shape change. This
ordering prevents a newly delivered requirement from being appended as
unscoped conversation history or hidden inside a blended mode label.

## Operation

```bash
python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/scripts/check_transition_workset.py

python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/scripts/check_transition_workset.py \
  --output .collab/memory/prompt-driven-engineering-workset-evaluation/worksets/transition-perspective-v1/coverage-report.json
```
