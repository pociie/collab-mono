# Phase 30: Identity Resolution And Independent Validation

- Phase ID: `public-professional-presence-research-30`
- Status: `not_selected`
- Parent roadmap: [00-roadmap.md](../00-roadmap.md)
- Candidate author: task-specific identity-resolution synthesizer
- Domain candidate author: curriculum/domain analyst
- Independent validator: independent knowledge verifier
- Acceptance owner: human gate
- Authority effect: `none`

## Intent

Determine whether source-reviewed evidence refers to the target, whether it
supports a current or historical professional/academic claim, and how the
evidenced work or research relates to cybersecurity or the broader IT field,
while preventing same-name false matches and correlated-source overstatement.

## Entry Gate

- Phase 20 is accepted and settled;
- the exact lane packets and source reviews are frozen;
- the exact curriculum-to-domain map and its effective-date limitations are frozen;
- the identity rule and non-numeric dispositions in the method document are
  unchanged;
- author and validator are distinct and disclose correlations; and
- the candidate output and private target path pass preflight.

## Owned Scope

1. Build an anchor matrix joining each candidate claim to the minimum necessary
   target anchors. The matrix may use official affiliation, named role,
   laboratory, project, publication, coauthor, public researcher identifier,
   professional portfolio, and consistent timeline; it excludes contact data.
2. Build a timeline that distinguishes dated historical events from current
   status.
3. Group correlated sources by origin and preserve counterevidence.
4. Apply the disposition contract without numeric scoring.
5. Freeze one candidate containing:
   - claim-by-claim disposition;
   - accepted evidence and counterevidence refs;
   - anchor matches and missing anchors;
   - source-family independence;
   - currentness and timeline limits;
   - excluded unrelated candidates without exposing their details; and
   - residual uncertainty.
6. Only after the identity gate, classify each eligible role/activity or
   graduate-study topic on the separate domain axis as `security_core`,
   `it_direct`, `it_adjacent`, `unresolved`, or `outside_declared_domain`.
7. Record employer/application sector separately and cite the observed title,
   team, task, project, technology, publication, or research-topic cues used.
8. Independently validate the frozen identity, status, and domain candidates
   against the same policy.

## Non-Responsibilities

- no new search except a single validator-requested source reread;
- no candidate mutation by the validator;
- no use of protected traits or private contact data as anchors;
- no phone, email, address, private handle, image, or family relationship as an
  anchor, even when it appeared on an otherwise eligible public page;
- no domain conclusion from degree, employer industry, certification, or a
  generic title alone;
- no report publication or contact;
- no majority vote or model-confidence override.

## Outputs

- runtime-private `identity-and-status-candidate/v1`;
- runtime-private `domain-relationship-candidate/v1`;
- `independent-identity-verification/v1` with authorship and correlation record;
- `independent-domain-verification/v1`;
- disposition: `verified`, `supported_single_source`, `historical_only`,
  `ambiguous`, `not_found_within_scope`, or `prohibited_or_unsafe`;
- minimal-claim projection requirements for Phase 40.

## Completion Contract

Complete when the validator binds the exact frozen identity/status and domain
candidates and returns
`accepted`, `accepted_with_limitations`, `revise`, or `quarantine`. Accepted
claims must satisfy the method's anchor, independence, source, and freshness
requirements. A domain label must additionally satisfy the work/topic-evidence
contract. Ambiguity is a valid terminal research result.

## Validation Ladder

1. deterministic: all evidence refs resolve and dispositions use the closed
   vocabulary;
2. identity: no name-only promotion and at least two non-name anchors for any
   resolved identity;
3. contact exclusion: no contact value, hash, partial value, search, comparison,
   or report exists; `contact_fields_ignored` is categorical only;
4. provenance: source-family/correlation and source dates are complete;
5. semantic: claims do not exceed what sources say;
6. domain: sector, work function, curriculum mapping, and relationship label
   remain separate and the broader-IT alternatives were considered;
7. privacy: no prohibited or unrelated data enters the candidate;
8. independent: validator checks the frozen revision without editing it.

## Retry And External-Blocker Policy

- One candidate revision is allowed only for a changed validation fingerprint.
- The validator may request one precise source reread, not a broad new search.
- A repeated rejection, unchanged ambiguity, or unchanged external blocker
  ends correction and returns `ambiguous`, `not_found_within_scope`, or
  `quarantine` as appropriate.

## Stop Or Replan If

- author and validator independence cannot be established;
- a resolved identity would require protected or prohibited data;
- currentness cannot support a current-status claim;
- domain relevance would require inferring undisclosed duties or back-projecting
  a later curriculum;
- material contradiction remains unresolved;
- the candidate would expose same-name third parties; or
- validation criteria change after the candidate is frozen.

## Successor

An accepted or accepted-with-limitations candidate may transition to
[Phase 40](40-minimal-report-and-settlement.md). A quarantined candidate stops
the run without a person-specific conclusion.

## Settlement

Freeze the validation decision, release author and validator assignments, and
carry forward only validated claims, necessary citations, limitations, and
expiry obligations.
