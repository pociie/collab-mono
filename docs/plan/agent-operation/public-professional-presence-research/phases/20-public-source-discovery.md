# Phase 20: Bounded Public-Source Discovery

- Phase ID: `public-professional-presence-research-20`
- Status: `not_selected`
- Parent roadmap: [00-roadmap.md](../00-roadmap.md)
- Primary owner: research coordinator
- Contribution owners: academic evidence scout and employment evidence scout
- Validator: source reviewer
- Authority effect: `none`

## Intent

Collect the smallest set of public, professionally relevant source records
needed to answer the admitted competency questions across academic,
cybersecurity/privacy, and broader-IT paths, without resolving identity or
producing a user conclusion.

## Entry Gate

- Phase 10 is accepted and settled;
- the exact private target brief, source policy, and budgets are bound;
- the exact period-aware curriculum-to-domain map is frozen;
- read-only web capability and target paths pass preflight;
- academic and employment gaps are independent enough for separate lanes; and
- each lane acknowledges its source, output, privacy, and stop contract.

If only one material gap remains, use one scout rather than decorative
parallelism.

## Owned Scope

### Academic lane

- search official university/graduate-school/laboratory pages, KCI, RISS,
  publisher/DOI records, public ORCID fields, and official conference pages;
- use a supplied public researcher or laboratory URL as a locator only, then
  validate its named affiliation, work, timeline, and source independently;
- collect only claims about graduate study, research affiliation,
  publications, or directly related professional activity;
- capture the disclosed research, thesis, laboratory, publication, or project
  topic needed for later security/IT domain classification;
- distinguish enrollment/current affiliation from historical publication or
  degree evidence.

### Employment lane

- search current official employer/team pages, official event/speaker pages,
  professional associations, and clearly person-controlled professional
  profiles;
- when a safe employer, project, publication, or public professional URL was
  supplied, use it to narrow the admitted source families without treating the
  locator as identity proof;
- run one bounded security/privacy queue and one bounded broader-IT queue using
  the shared professional-lane budget;
- cover broader IT families including software/product development, data/AI,
  cloud/platform, infrastructure/network, database, architecture, technical
  operations/service, quality, and technical consulting;
- collect only organization, public role, disclosed task/team/project/topic,
  field, and dated professional activity needed for the admitted question;
- do not infer employment from a GitHub contribution, social follow, location,
  or generic interest alone.
- do not stop after the security queue returns no evidence; settle the
  broader-IT queue independently.
- if an eligible page displays contact details, ignore the values and retain
  only `contact_fields_ignored: true`; never compare them with user input.

### Source review

- verify publisher/domain, page identity, date, first/self/third-party class,
  source-family correlation, and claim applicability;
- downgrade snippets, mirrors, copied biographies, stale pages, and inaccessible
  origins to lead-only, correlated, stale, or unavailable.

## Shared Evidence Packet

Each scout receives only:

- purpose and allowed claim types;
- private refs to the minimum target anchors;
- private refs to allowlisted professional locators, never contact identifiers;
- source ladder and prohibited-data list;
- query/document budget;
- evidence-record schema; and
- stop/escalation rules.

Scouts do not receive the other lane's mutable notes or candidate list.

## Outputs

- `academic-evidence-packet/v1` or explicit `not_selected`;
- `employment-evidence-packet/v1` or explicit `not_selected`;
- per-packet `source-review-report/v1`;
- query/source budget and access-disposition receipt;
- security and broader-IT queue coverage receipt, including deduplicated query
  and source-family fingerprints;
- unresolved-gap and contradiction list.

All person-specific outputs remain runtime-private.

## Completion Contract

Complete when every selected lane and professional queue is settled as
`completed`, `not_found`, `unavailable`, or `held`; every admitted item has a
source review; rejected and correlated evidence remains explicit; and no
identity, current-status, or domain-relationship claim has been accepted
prematurely.

## Validation Ladder

1. focused: evidence-record shape and field allowlist;
2. source: open the origin and verify publisher/date/claim;
3. privacy: scan for contact, location, unrelated social, and sensitive data;
4. redaction: confirm that incidental contact fields were neither captured nor
   compared and that pages supported a professional claim independently;
5. correlation: group copied/syndicated sources;
6. coverage: verify both security and broader-IT queues used the frozen map and
   shared budget without keyword cross-product expansion;
7. lane settlement: reconcile budget and unresolved gaps.

After a correction, rerun only the affected item and packet checks unless the
source policy, target anchors, or claim type changed; those changes return to
Phase 10.

## Retry And External-Blocker Policy

- Each lane has at most two research rounds under the method document's default
  query/document limits.
- One alternate eligible source family may be tried after access denial.
- No identical query/source fingerprint is retried.
- Login, rate limit, robots/access control, paywall, deletion, or unavailable
  origin is recorded; it is not bypassed.

## Stop Or Replan If

- a result contains prohibited or sensitive data that cannot be separated;
- a lane needs private accounts, brokers, leaked data, face search, contact, or
  access bypass;
- the source set expands beyond professional/academic relevance;
- a scout attempts to infer the work domain from employer sector, degree, or a
  generic title without task/topic evidence;
- a candidate requires a phone number, email address, private handle, photo, or
  family link to meet the identity threshold;
- taxonomy expansion becomes an unbounded keyword search;
- target anchors materially change;
- all apparent corroboration is one copied source family; or
- the budget is exhausted.

## Successor

An accepted transition may select
[Phase 30](30-identity-resolution-and-validation.md) when at least one
source-reviewed packet exists. A bounded negative result may also proceed so
the validator can verify `not_found_within_scope`.

## Settlement

Close search/browser resources, freeze lane packets and reviews, release scout
assignments, and retain raw page extracts only until Phase 40 settlement.
