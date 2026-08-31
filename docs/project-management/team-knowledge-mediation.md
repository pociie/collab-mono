# Team Knowledge Mediation

## Decision

Collab does not maintain a canonical fixed table of provider teams, consumer
teams, or default translation patterns. The participating contexts and contact
point are discovered for each work item from current, source-backed team
knowledge.

This avoids freezing today's dependency graph into organization policy and
allows teams to change language, boundary, public contract, and collaborators
through reviewed knowledge changes.

## Knowledge Inputs

For one goal, select the smallest current context from:

1. primary and candidate affected team knowledge homes under
   `docs/human-resources/teams/**`;
2. owning module responsibility READMEs and public surfaces;
3. module boundary and accepted architecture decisions;
4. reusable knowledge in `artifacts/knowledge/**`;
5. current Issue/Project/PR, exact Git candidate, and relevant Orca evidence;
6. authority, review, integration, and effect constraints.

Compose portable catalog/query/result evidence through the existing
[Knowledge Context Contract](../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md).
Private runtime locators, raw prompts/transcripts, credentials, and replayable
authority do not enter the portable team knowledge packet.

## AI Inference Procedure

AI may propose translation or mediation only after it records:

- work goal, terminal outcome, and candidate primary/affected teams;
- selected source refs, revisions/digests, applicability, and exclusions;
- overlapping terms and invariants;
- same words with different meanings and different words with equivalent
  intent;
- at least one candidate contact point or public contract;
- translation/mediation alternatives and why one is preferred;
- semantic loss, ambiguity, contradiction, unknowns, and confidence;
- Domain Steward, Product Decision Owner, Integration Owner, Effect Owner, and
  independent review needs;
- refresh and invalidation triggers.

The inference output is a proposal. It cannot select product priority, change a
team, publish knowledge, edit source, assign a role, request/accept review,
integrate a contribution, or perform an effect.

## Dynamic Pattern Selection

Patterns are selected after context discovery rather than assigned permanently
to team pairs. Candidates include:

| Observed need                                            | Candidate pattern                                      |
| -------------------------------------------------------- | ------------------------------------------------------ |
| consumer must not absorb provider-internal meaning       | Anti-Corruption Layer                                  |
| provider offers a stable versioned vocabulary            | Published Language                                     |
| consumer needs a purpose-specific projection             | Read Model or translation adapter                      |
| reusable capability reduces repeated consumer load       | X-as-a-Service / Platform as a Service                 |
| two contexts intentionally co-evolve one narrow model    | explicit Partnership or bounded Shared Kernel decision |
| external provider vocabulary must be tolerated           | Conformist mapping inside an adapter only              |
| meaning/priority conflict cannot be resolved technically | human mediation and `Model and decide` work item       |

Absence of evidence is not a reason to choose a generic pattern. Route unknown
meaning to the relevant Domain Steward or Product Decision Owner.

## Work-Item Record

Cross-team Issue/PR sections record:

```text
Selected team knowledge homes and revisions:
Primary team proposal and evidence:
Affected team proposals and evidence:
Terms/invariants needing translation:
Candidate patterns and contact points:
Preferred mapping and semantic loss:
Alternatives rejected:
Unknowns and confidence:
Domain Steward / decision owner / Review Partner:
Human confirmation or unresolved decision:
Refresh and invalidation triggers:
```

Do not store a dynamic pair as a permanent organization relationship unless
repeated accepted work demonstrates a durable context-map change and the owners
approve that architecture decision.

The
[non-executable example](./examples/team-knowledge-mediation.example.json)
shows how one work item can select two current knowledge homes, compare
patterns, retain semantic loss and an unresolved reviewer constraint, and avoid
creating assignments or provider effects.

## Mediation And Conflict Resolution

1. Each team owns meaning inside its bounded context.
2. A reviewed public contract owns cross-boundary exchange for its revision.
3. The translation owner proposes mapping; it does not decide the source
   domain's invariant.
4. Contradictory domain meanings route to both Domain Stewards.
5. Product tradeoffs route to Product Decision Owner.
6. repository/integration/effect conflicts route to their owning roles.
7. A non-author Review Partner validates the exact current candidate when
   required; current vacancy stays visible.

Any accepted reusable insight is proposed through the knowledge change
contract and one publication owner. AI inference never edits team knowledge
silently.
