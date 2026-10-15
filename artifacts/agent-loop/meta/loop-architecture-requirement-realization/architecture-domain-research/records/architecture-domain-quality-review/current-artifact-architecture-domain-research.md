# Current Artifact Architecture Domain Research And Work Application

## Research Outcome

The current engineering goal is best understood as two connected but distinct
capabilities:

1. keep one reusable operation loop capable of executing every supported agent
   architecture pattern, including repeatable fan-out/fan-in; and
2. give that loop a qualified, reusable way to decide which architecture
   domains must be researched, what each domain must establish, how compatible
   and opposing traits combine, and what evidence can be translated into work.

The first capability already has an accepted report-only candidate at
`artifacts/agent-loop/work/workflow-pattern-execution/**`. It owns the six
canonical execution patterns, activation evidence, waves, typed handoffs,
lossless synthesis, validation, delivery handoff, lifecycle, and resource
settlement. Creating another execution loop would duplicate that
responsibility.

The missing reusable seam is the second capability. This package therefore
adds a domain catalog and a research packet that can become qualified input to
the existing execution loop. It does not claim that a pattern ran, a gate
passed, or a result was accepted.

## Scope And Research Method

The investigation was intentionally restricted to `artifacts/**`. It did not
use product source, `docs/**`, `config/**`, `governance/**`, `.collab/**`, or
provider-private runtime state as research input or output.

The immutable baseline was commit
`98e453aab3509d11b1a872454f3e361d618c85d6`. At that revision,
`artifacts/**` contained 933 tracked files, including 32 common core files, 28
contract-package directories plus 32 package-root files, 34 hook files, 15
operation-loop directories, 6 top-level agent-context directories, and 55
knowledge files. These counts describe discovery scale, not completion or
quality.

The research method was:

1. inventory artifact roots and reusable entry points;
2. inspect canonical vocabulary and responsibility boundaries;
3. group contracts by the stable decision or lifecycle responsibility they
   own rather than by filename alone;
4. identify the research question each group must answer before work can rely
   on it;
5. identify properties that compose and properties that create a tension;
6. model dependencies across domains; and
7. map accepted findings to the smallest existing execution pattern and its
   gates.

The resulting catalog contains 14 domains, 13 trait dimensions, 8 artifact
classes, and 13 stable cross-domain edges.

## The Fourteen Domains

### 1. Architecture language and responsibility boundaries

Research goal: establish canonical identities and ownership before any
decomposition. Determine whether a statement refers to a goal, objective,
phase, Task, workflow, loop, profile, assignment, evidence, receipt,
contribution, integration, or another distinct unit. Then identify which
component owns the stable semantics and what it must not own.

Collect:

- canonical term definitions and excluded meanings;
- component responsibility and `mustNotOwn` boundaries;
- ambiguous aliases and provider anti-corruption mappings;
- overlap between proposed and registered responsibilities; and
- deterministic vocabulary or structure-check results.

Primary sources:

- `artifacts/loop-architecture/core/ubiquitous-language-governance.md`;
- `artifacts/loop-architecture/core/engineering-ubiquitous-language-vocabulary.json`;
- `artifacts/loop-architecture/core/workflow-loop-agent-responsibility-governance.md`; and
- the engineering decision rubric's component-responsibility catalog.

Work use: reject identity collapse, choose reuse or composition, and serialize
work when two components claim the same responsibility.

### 2. Knowledge, context, and evidence

Research goal: establish what is known, where it came from, where it applies,
how fresh it is, what limits it, and which conflicts or unknowns remain. Then
project only the bounded claims needed by each consumer and phase.

Collect:

- source identity, revision, content digest, authority class, and freshness;
- claim epistemic kind, applicability, confidence, limitation, and source refs;
- exclusions, stale material, contradictions, and unavailable evidence;
- Knowledge Projection roles and non-overridable constraints; and
- execution-context ordering, omissions, compression, and budgets.

Primary sources are knowledge governance, knowledge contextualization
governance, the knowledge-context contract, and the artifact knowledge
repository entry point.

Work use: build one immutable evidence baseline before choosing an execution
shape, give each selected pattern role only its bounded view, and prevent
retrieval ranking or context inclusion from becoming authority.

### 3. Six-mode routing and workflow-pattern selection

Research goal: resolve the purpose, effect intent, output type, temporal scope,
contribution model, and architecture need. Preserve missing or conflicting
facts and select the smallest viable structural candidate.

Collect:

- all six structural facts and their provenance;
- the exact route revision and reassessment triggers;
- activation signals for pipeline, fan-out/fan-in, expert pool,
  generator-validator, supervisor, or hierarchical delegation;
- rejected candidates and reason codes;
- execution-surface capability and provenance needs; and
- distinct selected, activated, completed, accepted, and converged states.

Primary sources are pre-route workflow resolution, the AI execution routing
catalog, the six-mode follow-up routing contract, and the phase-pattern
selection vocabulary.

Work use: keep a pattern name as a hypothesis until its distinct activation
and completion artifacts materialize.

### 4. Workflow, loop, and dynamic composition

Research goal: determine whether registered topology and lifecycle semantics
already cover the objective. Model stages, typed edges, bounded iteration,
checkpoints, recovery, convergence, and exit independently.

Collect:

- registered workflow, loop, skill, and responsibility coverage;
- exact stage or phase inputs, outputs, dependencies, validation, and exits;
- retry budgets, fingerprints, checkpoints, and recovery paths;
- finite residual gaps and why composition cannot cover them; and
- expiry, rollback, non-promotion, and compatibility evidence for dynamic
  blueprints.

Primary sources are loop governance, the composition guide, dynamic-loop
composition, and operation-modeling framework contracts.

Work use: reuse the workflow-pattern executor for pattern mechanics. Create a
dynamic blueprint only for a finite uncovered topology, and keep it ephemeral
and report-only.

### 5. Agent responsibility, knowledge use, and instruction quality

Research goal: bind one bounded responsibility to its knowledge, instruction,
capability, output, stop, and validation contracts. Separate responsibility,
persona, expertise evidence, authority, and runtime assignment.

Collect:

- registered profile coverage and a finite residual responsibility gap;
- task and phase-specific Knowledge Projection needs;
- ordered instruction source refs and digests;
- prompt method activation evidence, budgets, failure modes, and stop policy;
- tool and effect boundaries; and
- independent output validation and expiry.

Primary sources are agent composition governance, agent knowledge-role
governance, dynamic-agent composition, and the prompt-engineering contract.

Work use: give each model-backed research or synthesis consumer its own prompt
contract reference. Store no prompt body, transcript, or private reasoning.

### 6. Authority, instruction admission, human gates, and assurance

Research goal: locate the independent owners of work, phase, capability,
effect, instruction admission, approval, acceptance, integration, and
settlement. Determine what evidence each requires and what no report may
infer.

Collect:

- policy and owner roots for every material gate;
- Task acknowledgement and exact capability-probe receipts;
- runtime convergence and effect-reconciliation evidence;
- human decision identity, exact subject digest, and scope;
- assurance-agent eligibility and authority ceilings; and
- missing, expired, conflicting, or rejected gate evidence.

Primary sources are instruction execution admission, phase acceptance,
assurance-control transition, and team-work admission contracts.

Work use: a research packet can say a gate is required, unavailable, or
conflicting. It cannot label the externally owned gate satisfied; the owning
contract carries that decision and evidence.

### 7. Runtime capability, tools, providers, and environment

Research goal: establish whether the selected execution surface can actually
place work, obtain Task acknowledgement, deliver output, accept completion,
close Dispatch, dispose terminals, and settle resources. Keep portable
semantics outside provider adapters.

Collect:

- exact capability and adapter version;
- target, placement, worker-start, acknowledgement, and delivery receipts;
- effect class, pre-read, idempotency, post-read, and reconciliation;
- provider state before and after an effect;
- typed unavailable, denied, stale, uncertain, and incompatible states; and
- fallback and stop behavior.

Primary sources are tool integration governance, the tool-adapter contract,
runtime capability catalog, and execution provenance governance.

Work use: keep an architecture selected-but-not-activated when a required
capability stage is missing. Tool availability never grants permission.

### 8. Work coordination, phase control, and change propagation

Research goal: convert an objective into revision-bound phases and exact Task
dependencies, then propagate material changes without treating retained worker
or Run-wide totals as current phase state.

Collect:

- objective, phase, revision, Task, dependency, input, output, and owner refs;
- exact active phase and transition digest;
- path and semantic-domain impact of new requirements;
- acknowledgement from affected owners;
- successor release conditions; and
- repeated failure fingerprints or unchanged external blockers.

Primary sources are the work-coordination graph, harness phase contract,
issue-worktree orchestration, and active-work change-impact loop.

Work use: give every executable phase its own contract, advance only from a
digest-bound transition, and replan rather than recreate equivalent failed
Tasks.

### 9. Execution, handoff, result reconciliation, and review

Research goal: determine which pattern roles can act independently, what
crosses each handoff, and how every claim, dissent, rejection, deferral,
conflict, and unknown is represented in the selected pattern's result.

Collect:

- immutable input and pattern-specific role views;
- source, framing, tool, model, organizational, ownership, path, and semantic
  correlation;
- bounded role, input, output, and stop contracts;
- send, acknowledgement, reconciliation, fallback, and supersession receipts;
- result classification for every required packet, including fan-in
  classification only when `fan_out_fan_in` is selected; and
- independent candidate validation and resource settlement.

Primary sources are workflow-pattern execution, distributed coordination,
agent review, and semantic-contribution reconciliation.

Work use: choose the smallest justified pattern. Use fan-out/fan-in only with
at least two independent bounded lanes and one explicit aggregation rule.
Different role names or worktrees do not prove independence.

### 10. Runtime state, lifecycle, convergence, and recovery

Research goal: preserve every independent lifecycle axis and recover from
interruption without inventing completion.

Collect:

- selected, activated, completed, accepted, converged, rejected, blocked,
  interrupted, recovered, and settled evidence;
- Task, Dispatch, worker, terminal, worktree, contribution, delivery, and
  effect projections;
- immutable checkpoints and mutable progress;
- failure fingerprints and retry counts;
- orphaned contribution reachability; and
- resource and terminal disposition.

Primary sources are runtime work-session governance, work-history recovery,
runtime-operation convergence, and post-completion reconciliation.

Work use: distinguish a worker signal from Task completion, acceptance, and
convergence. Stop after the configured unchanged-fingerprint limit.

### 11. Worktree, source control, integration, and delivery

Research goal: protect dirty-path ownership, exact Git bases, immutable
contributions, target drift, validation, integration, delivery, and retirement.

Collect:

- repository, branch, HEAD, tree, base, integration target, and observed target
  HEAD;
- raw dirty-path inventory and owners;
- path and semantic claims across related worktrees;
- contribution commit, changed paths, governing digests, and reachability;
- independent validation and target-overlap checks; and
- integration, push, pull-request, settlement, and retirement receipts.

Primary sources are source-control, worktree-lifecycle, branch-operation, and
shared-worktree coordination governance.

Work use: admit a second writer in the verified worktree only when its atomic
path/domain/resource/output/effect claim is conflict-free and unrelated dirty
state is fully attributable. Serialize shared effects or route to an isolated
worktree for a closed reason. Isolation is not permission to bypass unresolved
semantic or ownership conflict.

### 12. Artifact identity, workspace memory, privacy, and retention

Research goal: identify whether information is a reusable tracked artifact, a
generated bundle, dynamic blueprint, mutable runtime record, private context,
sanitized shared projection, or review record.

Collect:

- artifact identity, owner, root, lifecycle, revision, and expiry;
- private, sensitive, generated, ignored, or provider-bound fields;
- source namespace and projection provenance for workspace memory;
- sanitization, publication, promotion, rollback, and retirement evidence;
- prohibited prompt, reasoning, transcript, credential, personal, absolute
  path, and runtime-handle material; and
- current versus source-worktree memory identity.

Primary sources are runtime-artifact governance, runtime-artifact bundle,
workspace-memory operation, and reasoning-evidence retention contracts.

Work use: persist only portable claims and metadata. Never merge peer memory
into the active runtime root or infer work completion from file state.

### 13. Quality gates, evaluation, reuse decisions, and promotion

Research goal: establish non-compensatory success criteria for one immutable
candidate and decide whether evidence supports reuse, composition,
improvement, a report-only candidate, task-local retention, or retirement.

Collect:

- quality-attribute scenarios and mandatory criteria;
- representative, edge, adversarial, stale, ambiguous, and effect-uncertainty
  cases;
- exact candidate and baseline digests;
- deterministic and semantic validation with independent ownership;
- false-positive, false-negative, parity, rollback, and waiver evidence; and
- promotion or retirement prerequisites.

Primary sources are loop execution guardrails, the engineering decision
rubric, six-mode offline evaluation, and governance-fitness management.

Work use: a schema pass cannot compensate for a semantic mandatory failure.
Keep new automation report-only until representative evidence and separate
owner acceptance exist.

### 14. Observability, feedback, improvement, and retirement

Research goal: join accepted outcomes to flow, quality, cost, handoff,
recovery, and data-quality observations without turning a metric into a gate or
authority source.

Collect:

- the usage-to-session-to-Dispatch-to-Task-to-phase-to-pattern-to-accepted
  output-to-delivery chain;
- join coverage and missing edges;
- wall, queue, active-worker, validation, rework, and fan-in wait time;
- repeated failure fingerprints and bottlenecks;
- correction, withdrawal, invalidation, and observation windows; and
- improvement, evaluation, promotion, waiver, and retirement evidence.

Primary sources are operational observability governance and contract, slice
delivery observability, and the session-slice delivery loop.

Work use: suppress cost-per-success or efficiency comparisons when the exact
accepted-outcome join is incomplete.

## Composable And Opposing Traits

The trait dimensions answer a different question from the domains. A domain
says what responsibility is being investigated; a trait dimension says how
that responsibility behaves and what it must be combined with.

| Trait poles                             | Combination rule | Practical interpretation                                                                 |
| --------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------- |
| policy / mechanism                      | compose          | Policy constrains operation; mechanism cannot invent policy.                             |
| reusable / run-bound                    | separate         | Track stable semantics, keep assignments and receipts bound to a run.                    |
| report-only / effect-authorizing        | gate             | A report informs but never becomes an effect decision.                                   |
| declared / observed                     | reconcile        | Compare stated intent with actual repository or runtime state.                           |
| immutable / mutable                     | reference        | Interpret mutable progress through exact revisions, digests, and checkpoints.            |
| provider-neutral / provider-bound       | adapter          | Keep domain semantics in ports and provider mechanics in adapters.                       |
| centralized / distributed               | coordinate       | Preserve local ownership while giving result reconciliation one bounded synthesis owner. |
| deterministic / semantic                | validate         | Use checks for shape and relationships, reviewers for meaning and applicability.         |
| serialized / parallel                   | bound            | Parallelize only independent lanes; serialize conflicts and shared claims.               |
| independent / correlated                | disclose         | Measure source and process correlation instead of counting agents.                       |
| strict / experimental                   | promote          | Start new controls report-only, evaluate, then promote separately.                       |
| durable / ephemeral                     | project          | Instantiate ephemeral runtime material from durable definitions without promotion.       |
| closed vocabulary / discovered evidence | bind             | Use closed contract values while retaining unknown and conflicting observations.         |

These are not always mutually exclusive runtime states. Many valid designs are
`balanced` or `context_dependent`: deterministic schema validation plus
semantic review, reusable loop definition plus run-bound execution, or a
provider-neutral contract plus a provider adapter. `conflicting` is reserved
for evidence that cannot be composed safely and must survive reconciliation as an open
record.

## Cross-Domain Dependency Model

```text
language/boundaries
        |
        v
knowledge/evidence --> six-mode routing --> loop/workflow composition
        |                                      |
        |                                      v
privacy/retention ----------------> agent responsibility + prompt quality
                                               |
authority/admission --> capability/tools ------+
        |                                      |
        v                                      v
phase/work coordination ------------> execution/handoff/reconciliation
                                               |
worktree/source delivery ----------------------+--> lifecycle/recovery
                                                      |
quality/evaluation <--------- observability/improvement
```

The diagram is an ordering and dependency aid, not an authority graph. In
particular, routing does not satisfy admission, capability does not grant
effect authority, validation does not accept a candidate, and observability
does not promote a control.

## Turning Research Into Work

### Step 1: Freeze scope and baseline

Record one objective revision, allowed artifact root, excluded roots, success
criteria, catalog digest, commit, exact source paths, content digests, evidence
kinds, and limitations. If the baseline or a material source changes, create a
new packet revision.

### Step 2: Select domains by consequence

Always include language and boundary analysis. Add knowledge and routing when
evidence or architecture choice matters. Add authority, capability,
worktree/delivery, privacy, and quality domains whenever the work can write,
delegate, call tools, publish, integrate, or expose sensitive material. Add
lifecycle and observability for repeated or multi-stage work.

Do not select every domain mechanically. Record why each selected domain can
change a decision, output, validation criterion, gate, or stop condition.

### Step 3: Build one immutable evidence packet

Materialize one immutable source snapshot before selecting the execution
shape. Record selected research-objective IDs, relevant source refs, expected
finding schema, output refs, budgets, stop conditions, and known unknowns.
After pattern selection, project only the bounded view required by each stage,
role, specialist, attempt, task, or delegation level. This prevents execution
participants from silently changing the problem without assuming lanes exist.

### Step 4: Choose the research execution shape

| Situation                                               | Smallest candidate        | Required evidence                                                               |
| ------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------- |
| ordered inventory, classification, synthesis            | `pipeline`                | at least two ordered stages and explicit output-to-input edges                  |
| two or more independent domain lenses over one baseline | `fan_out_fan_in`          | shared input, bounded lanes, correlation disclosure, aggregation rule           |
| one rare specialist must be selected from alternatives  | `expert_pool`             | candidate capabilities, route reason, and rejected candidate reasons            |
| one packet is authored then independently checked       | `generator_validator`     | distinct bindings, exact criteria, revision cap, unchanged-fingerprint stop     |
| assignments must change from observed events            | `supervisor`              | dynamic assignment evidence, caps, interruption policy, final aggregation owner |
| genuinely nested ownership levels exist                 | `hierarchical_delegation` | non-overlapping subareas, escalation, local synthesis at every level            |

For the current bounded implementation work, `single_task + pipeline` is the
appropriate execution structure. For later broad research across several
independent domains, the packet naturally becomes the shared input to
`fan_out_fan_in`.

### Step 5: Materialize pattern-specific outputs

Every pattern-owned output emits:

- domain and research-objective IDs;
- owner and exact source refs;
- claims with confidence, applicability, and limitations;
- unknowns and required evidence;
- conflicts and their current disposition;
- applicable trait assessments;
- reuse or composition recommendation; and
- stop or escalation conditions.

Materialize the shape selected in Step 4:

| Pattern                   | Materialized work unit             | Required reconciliation boundary                              |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------- |
| `pipeline`                | ordered stages                     | each output-to-input edge and terminal stage                  |
| `fan_out_fan_in`          | independent bounded lanes          | predeclared lossless fan-in                                   |
| `expert_pool`             | selected specialist                | route decision, rejected alternatives, and specialist output  |
| `generator_validator`     | bounded attempts                   | exact criteria, decision, feedback provenance, and stop route |
| `supervisor`              | dynamically assigned finite tasks  | frozen terminal task set and aggregation owner                |
| `hierarchical_delegation` | non-overlapping delegated subareas | local synthesis at every level and root synthesis             |

A contradiction reviewer, when selected, records counterevidence and
correlation before synthesis. Participants that share the same sources, prompt
framing, model, tool, organization, or owner are not automatically independent.

### Step 6: Perform lossless result reconciliation

The synthesis owner classifies every claim as accepted, rejected, deferred, or
unresolved and retains every unknown and conflict. Cross-domain relationships
then state which domain depends on, constrains, reinforces, tensions,
validates, observes, or delivers for another. Trait compositions explain why
opposing poles can be balanced or why they conflict.

For `fan_out_fan_in`, this reconciliation is the predeclared fan-in. Other
patterns retain their own topology-specific terminal and synthesis identities.
The checker rejects a packet that drops a claim, unknown, or conflict.

### Step 7: Apply the engineering decision rubric

For each proposed work application, compare registered components and decide
whether to reuse, compose, improve, create a report-only candidate, retain the
logic only for this task, or retire something. Mandatory failures and
unavailable evidence are non-compensatory; a favorable average must not hide
them.

### Step 8: Bind work applications

Translate only accepted claims into work applications. Each application names:

- objective and selected domain IDs;
- source claim refs;
- primary and rejected pattern candidates;
- owner and independent validator;
- model-backed consumers and prompt-contract refs;
- exact inputs, outputs, artifact-only write paths, and dependencies;
- validation criteria and stop conditions; and
- the existing workflow-pattern execution contract.

This is still a candidate. A work application cannot claim that the selected
pattern activated.

### Step 9: Re-evaluate independent gates

Check ownership, phase, capability, effect, instruction admission, independent
validation, and settlement separately. Any missing or conflicting gate stays
visible. Do not transform `required` or `unavailable` into `satisfied` because
the packet or checker passed.

### Step 10: Execute, validate, deliver, and observe

After separate routing and admission, the workflow-pattern execution loop owns
activation, waves, handoffs, completion, independent validation, delivery
handoff, and settlement. Session-slice delivery owns commit sets and final
delivery evidence. Operational observability records lifecycle and join
quality. Improvement or promotion starts another bounded decision; it is not
automatic.

## Conditional Multi-Agent Pattern Profiles

Do not bind broad research to one topology before Step 4. The reusable
responsibilities are evidence snapshot ownership, bounded research,
contradiction review when justified, lossless synthesis, independent
validation, and separately owned runtime/effect/acceptance/delivery/settlement
gates. A selected pattern materializes those responsibilities differently:

- a pipeline assigns ordered research stages;
- an expert pool selects one capability-specific researcher;
- generator-validator separates packet production from validation;
- a supervisor changes bounded assignments from observed events;
- hierarchical delegation gives genuine subarea owners local synthesis; and
- fan-out/fan-in creates independent lanes over one immutable baseline.

When broad research actually selects `fan_out_fan_in`, a practical reusable
topology is:

1. one scope and evidence-snapshot owner;
2. one bounded researcher per independent domain cluster;
3. an optional contradiction reviewer that does not edit lane findings;
4. one synthesis owner that cannot validate its own fan-in;
5. one independent packet validator; and
6. separately owned runtime, effect, acceptance, delivery, and settlement
   gates.

Group domains into lanes only after selecting `fan_out_fan_in` and only when
doing so reduces correlation rather than hiding it. A reasonable candidate
clustering is:

- semantics lane: language, knowledge, routing;
- composition lane: workflow/loop, agent responsibility, prompt quality;
- control lane: authority, admission, capability, tools;
- execution lane: coordination, handoff, lifecycle;
- delivery lane: worktree, source control, artifact privacy;
- assurance lane: quality, evaluation, observability.

These clusters are candidates, not fixed agent profiles. Compare them with the
registered responsibility catalog. If one registered profile covers a lane,
reuse it. If only a finite remainder is uncovered, create a dynamic-agent
blueprint with inherited responsibility, narrowed authority, exact Knowledge
Projection, prompt-contract binding, validator, expiry, and non-promotion
status.

## Information Placement

Use these locations consistently:

- stable domain identities, questions, traits, and relationships:
  `artifacts/agent-loop/meta/loop-architecture-requirement-realization/architecture-domain-research/`;
- reusable execution mechanics:
  `artifacts/agent-loop/work/workflow-pattern-execution/`;
- curated durable claims with provenance, confidence, applicability, conflict,
  and refresh rules: `artifacts/knowledge/**`, but only through its separate
  change and publication ownership;
- reusable agent responsibilities and capabilities: `artifacts/agents/**`;
- independent review records: the owning artifact review location; and
- generated or live runtime packets: their separately governed runtime roots,
  never this tracked package.

This candidate intentionally does not edit `artifacts/knowledge/**` because a
separate active workstream owns overlapping knowledge and registry material.
The reusable research basis is therefore stored as a package reference, while
future knowledge publication remains a separate optimistic change-set and
validation flow.

## What The Current Candidate Establishes

The candidate establishes:

- one artifact-only architecture-domain catalog;
- explicit research objectives and required evidence kinds per domain;
- composable and opposing trait dimensions with combination rules;
- a digest-bound research packet with unknown and conflict preservation;
- lossless result reconciliation and accepted-claim-only work translation;
- exact prompt-quality binding coverage without retained prompt content;
- explicit ownership, phase, capability, effect, instruction, validation, and
  settlement gates; and
- deterministic positive and adversarial fixtures.

It does not establish:

- semantic completeness of all future domain research;
- real independence of future agents;
- live runtime capability or pattern activation;
- source or knowledge truth;
- owner acceptance, publication, integration, or promotion; or
- final settlement of a future multi-agent run.

Those remain evidence-producing steps owned by the existing contracts and
operation loops named above.
