# Phase 32 Implementation Log

- Added versioned canonical redemption and revocation payloads to Tool Runtime.
- Added HMAC-SHA256 request signing with a minimum 32-character deployment
  secret and a 30-second receiver clock-skew ceiling.
- Design Editor signs server-to-server lease redemption over timestamp, exact
  tool origin, and the one-time provisioning token.
- Admin verifies production redemption before consuming the token. Development
  remains loopback-only and unsupported profiles fail closed.
- Admin signs credential-revision revocation over timestamp, exact tool origin,
  and revision; Design Editor verifies it before mutating its session registry.
- Missing production secrets fail before network dispatch or state mutation.
- The shared secret is used only by the trusted Admin and Design Editor server
  processes and is not part of React tool settings or child image policy.
