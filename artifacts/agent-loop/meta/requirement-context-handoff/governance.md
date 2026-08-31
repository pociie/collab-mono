# Requirement Context Handoff Meta Loop

## Purpose

Preserve explicit user and Agent requirements, corrections, concerns, and
bounded-context meaning before another interaction subject consumes them. The
Meta Loop applies to direct messages and human-Agent interaction as well as
multi-Agent execution; it does not depend on a coordination pattern.

The Agent Architecture named in `loop.yaml` is the Meta Loop's reusable
operator/validator implementation binding only. It neither selects nor
constrains the communication topology of the source and receiver. Direct
Agent-to-Agent and Agent-to-`human_agent` paths invoke the same ports and Gate
even when no coordination policy exists.

## Role Separation

| Role               | Owns                                                                                   | Does not own                                               |
| ------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| source subject     | attributable statements, corrections, and expected next-action refs                    | target interpretation or acknowledgement                   |
| context curator    | typed candidate extraction and smallest complete semantic slices                       | source truth, language ownership, transport, or authority  |
| context validator  | deterministic requirement/language fidelity validation                                 | candidate repair or receiver acceptance                    |
| receiver           | exact digest-bound interpretation projection, intended actions, uncertainty, rejection | silent semantic rewrite                                    |
| alignment resolver | non-compensatory sender/receiver projection comparison and bounded clarification       | either party's meaning, transport, or execution            |
| Knowledge owner    | Bounded Context, Ubiquitous Language, Context Map, translation meaning                 | message delivery or task execution                         |
| Gate evaluator     | reusable semantic-consumption condition                                                | message authorship, human decision, or execution admission |

## Guaranteed Local References

- the [contract](./contract.md), [policy](./policy/semantic-context-handoff.policy.json),
  [resolution algorithm](./algorithms/requirement-context-resolution/algorithm.json),
  [alignment algorithm](./algorithms/receiver-understanding-alignment/algorithm.json), and
  [rubric](./vocabularies/requirement-context-handoff-quality-rubric.json);
- Knowledge-owned Ubiquitous Language and Context Map contracts; and
- the semantic-context-fidelity Gate and semantic-context-handoff Hook.

## Discovered Runtime Evidence

- current source message ref and digest;
- sender/receiver subject kinds and exact boundary;
- typed requirement candidates and predecessor resolution;
- current vocabulary, Context Map, translation, and excluded-meaning evidence;
- receiver-produced interpretation, intended-action, acknowledgement, or rejection;
- previous unresolved fingerprint and bounded clarification-round evidence; and
- frozen statement-oracle, accepted-outcome, clarification, and rework joins
  when quality claims are evaluated.

Message bodies and private reasoning remain outside tracked artifacts.

## Governance Flow

1. Bind one exact source message and semantic boundary.
2. Extract typed candidates without treating inference as source fact.
3. Resolve correction lineage, requirement coverage, concern slices, language
   identities, translation, conflicts, and unknowns.
4. Deliver only the opaque, digest-bound envelope needed by the receiver.
5. Require the exact receiver to project statement meaning, Bounded Context,
   context slice, excluded meanings, uncertainty, and intended next action.
6. Run receiver-understanding alignment. Request only exact unresolved refs;
   stop unchanged fingerprints or exhausted clarification rounds.
7. Evaluate the semantic-context-fidelity Gate against the alignment digest.
8. Settle an open, held, rejected, or
   require-context receipt.

## Guardrails

- no Workflow Pattern, Agent Architecture, Swarm, or provider dependency;
- no stable Agent home-domain field or whole-vocabulary prompt injection;
- no same-spelling semantic merge across concerns or Bounded Contexts;
- no delivery, agreement, human participation, or Gate state as authority;
- no acknowledgement without an exact receiver projection as understanding;
- no raw message, transcript, private reasoning, secret, or runtime handle in
  portable artifacts; and
- no equivalent clarification round without a changed source, receiver
  projection, meaning, translation, conflict, unknown, intended action, or
  unresolved fingerprint.

## Stop Conditions

Stop and hold semantic consumption when the source digest, outer objective,
outcome, concern, semantic identity, translation, protected excluded meaning,
material conflict/unknown, correction ownership, or receiver acknowledgement
projection is missing or contradictory. Stop the handoff when the same
unresolved fingerprint repeats beyond its bound or the round budget is
exhausted.
