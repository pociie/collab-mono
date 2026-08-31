---
name: assess-simulation-evidence
description: Assess one frozen reusable Artifact or Loop Architecture subject against one settled external-workset evidence packet. Use for provider-neutral evidence interpretation with protected evidence floors and independent review. Do not use this Skill to operate Harbor, repair the subject, accept an outcome, or treat provider reward as Artifact quality.
---

# Assess Simulation Evidence

## Purpose

Assess one frozen reusable Artifact or Loop Architecture subject against one
settled external-workset evidence packet. This Skill interprets evidence; it
does not operate Harbor or another provider.

## Inputs

- exact subject identity, revision, objective and digest;
- frozen criteria, method, controls and evaluator boundary;
- `engineering-workset-simulation-evidence/v1`; and
- independent-review, privacy, stop and invalidation constraints.

## Procedure

1. Validate exact subject and settled simulation-evidence bindings.
2. Separate provider, platform, task, verifier, model, Artifact, Workflow,
   Architecture, Swarm and evaluator findings.
3. Evaluate benchmark outcome independently from Artifact and architecture
   criteria.
4. Apply mandatory evidence floors before qualifying or comparative criteria.
5. Preserve counterevidence, limitations, disagreement and unavailable facts.
6. Obtain independent review and emit a report-only disposition.

## Stop Conditions

- unsettled or private provider evidence;
- subject, task, environment, verifier, arm, rubric or evaluator drift;
- missing independent review for a material semantic claim;
- benchmark reward being used as acceptance or improvement authority; or
- a mandatory evidence gap.

## Output

`engineering-simulation-evidence-assessment/v1` with separate outcome,
Artifact, architecture, failure-owner, limitation, disagreement and
disposition fields. It grants no authority or effect.
