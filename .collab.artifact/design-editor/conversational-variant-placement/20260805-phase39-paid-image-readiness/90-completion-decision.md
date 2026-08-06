# Phase 39 Completion Decision

Status: **paid readiness gate implemented; paid generation still waiting for
operator configuration**.

The next run no longer needs to rediscover whether the environment is ready.
After the user registers the OpenAI Images credential through React's write-only
control and saves the non-secret policy, rerun the same preflight with
`--require-ready`. A ready report authorizes moving to a fresh React-issued Design
Editor session and one generator action. It does not itself authorize or perform
the paid call.
