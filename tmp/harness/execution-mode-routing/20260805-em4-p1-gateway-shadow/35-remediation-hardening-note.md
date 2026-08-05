# EM4-P1 Recorder Prototype Hardening Note

## Result

`PASS-HARDENED` — the B2 exact-admission boundary now requires the observation object to
use exactly `Object.prototype` and all observation arrays to use exactly `Array.prototype`
before any field or array method is read.

This closes the re-review candidate where an Array subclass or custom prototype could
override `some` after passing the exact own-key check. Focused tests prove custom
observation prototypes, Array subclasses, and custom array prototypes are rejected with
`shadow observation material invalid`, while malicious inherited getters and methods are
never invoked.

The change is private recorder hardening only. It changes no public DTO, effective route,
policy decision, authority, Runtime collaboration, or rollback semantics. No commit was
created.
