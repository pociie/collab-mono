# Phase 23 Safety Review

## result

`accepted`

- The full worst-case ceiling is still reserved before dispatch.
- Observed settlement cannot include unstarted planned candidates.
- Within-round duplicate events cannot inflate settlement.
- Regeneration is counted separately and remains bounded by the existing
  `maxCandidates` policy.
- Cancellation before first candidate releases the reservation into a zero-unit
  settlement.
- Partial success/failure settles only observed candidates.
- Terminal replay does not re-enter provider or governance code.
- Durable operation governance and ledger snapshot use the same count.
- No provider-specific response or remote receipt is persisted.

## residual

Vision-critic calls remain a separate ungoverned cost envelope. HTTP attempt
billing, if a selected provider bills failed/retried attempts differently, must
be represented by a future provider-specific explicit unit event rather than
guessed here.
