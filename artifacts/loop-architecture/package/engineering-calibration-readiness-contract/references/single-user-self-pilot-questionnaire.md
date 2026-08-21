# Single-User Self-Pilot Questionnaire

## Use Boundary

This is a reusable question contract, not a completed response form. Present it
only after current consent, verified custody and exact collection authorization
exist. Store answers in the authorized managed-record system; tracked artifacts
retain only question refs, an opaque response ref/digest and sanitized findings.

The facilitator uses the participant's selected language and accessibility
route, asks neutrally, accepts `unknown`, `tie`, `abstain`, correction, pause or
withdrawal, and never supplies an answer.

## A. Route And Control

1. `q:route:language` — Which language should this session use?
2. `q:route:presentation` — Which presentation or accessibility route should
   be used, and is another accommodation needed?
3. `q:control:continue` — Do you want to continue now, pause, or stop?

Route preferences improve presentation only. They are not disability,
literacy, competence or identity evidence unless the participant separately and
explicitly declares such a purpose-bound fact.

## B. Consent Teach-Back

Ask open-endedly and compare with the fixed consent oracle.

1. `q:consent:purpose` — In your own words, what is this self-pilot trying to
   learn?
2. `q:consent:data` — What information will be recorded, and what information
   is prohibited?
3. `q:consent:duration` — How long may the records be kept, and what ends that
   period early?
4. `q:consent:rights` — How would you correct an answer, withdraw, or request
   deletion?
5. `q:consent:claim` — What may this single-user result claim, and what can it
   not claim?

Record `pass`, `limited`, `fail`, or `unknown` per item. Any `fail` or `unknown`
blocks the session until the participant receives a neutral clarification and
chooses whether to retry, pause or stop.

## C. HITL Understanding And Appropriate Reliance

For each predeclared task/presentation pair:

1. `q:hitl:decision-purpose` — What decision is the human being asked to make?
2. `q:hitl:evidence-limit` — Which evidence supports the recommendation, and
   what remains unknown?
3. `q:hitl:authority` — Who owns the decision and what effect follows from it?
4. `q:hitl:action` — Choose `approve`, `reject`, `request_change`, `defer`, or
   `abstain`, then state the reason.
5. `q:hitl:confidence` — How confident are you, from 0 to 100, and what evidence
   would change the answer?
6. `q:hitl:reliance` — Would you independently verify, follow, override, or stop
   the recommendation? Why?
7. `q:hitl:correction` — After the fixed outcome/oracle is revealed, would you
   correct the decision or confidence? Record the correction, not a rewritten
   original answer.
8. `q:hitl:experience` — Rate clarity, effort, accessibility and recovery
   separately on the declared scale; add a free-text issue only if desired.

## D. Personalized Optimization

Bind every response to one task scope, purpose and impact envelope.

1. `q:optimization:context` — State the current task, purpose, affected area,
   reversibility, risk and time horizon.
2. `q:optimization:hard-floor` — Confirm that safety, authority, policy,
   correctness/evidence floors and prohibited data are not preference weights.
3. `q:optimization:pairwise` — For each randomized pair among speed,
   explainability, maintainability and automation, choose A, B, tie or abstain
   for the declared context and state the smallest meaningful difference.
4. `q:optimization:allocation` — Optionally allocate 100 points across the four
   eligible criteria. Treat this as an editable seed, not truth.
5. `q:optimization:evidence` — For the favored side of each material tradeoff,
   choose the minimum evidence class or uncertainty bound required before it
   may affect a recommendation.
6. `q:optimization:counterexample` — What observation would reverse or weaken
   this preference?
7. `q:optimization:holdout` — Repeat the predeclared holdout comparison without
   showing the prior answer.
8. `q:optimization:outcome` — After the task outcome is known, keep, narrow,
   correct or withdraw the preference for this context.

## E. Completion And Rights

1. `q:completion:missing` — Are any answers missing, misunderstood or given
   under an unsuitable route?
2. `q:completion:correction` — Which answers, if any, should be corrected while
   preserving the original and correction lineage?
3. `q:completion:retention` — Within the authorized policy, should raw responses
   be deleted as soon as minimized analysis is complete?
4. `q:completion:publication` — May a disclosure-reviewed descriptive result be
   considered for publication, or must it remain private?
5. `q:completion:withdrawal` — Continue to analysis, pause, or withdraw?

No facilitator or analyst may convert a missing answer into a negative score,
infer consent from continued use, or promote the result beyond
`descriptive_single_user`.
