#!/usr/bin/env python3
"""Shared evidence-signal policy for harness runner-generated intake drafts.

This support policy keeps the next-action report and promotion intake validator
aligned on which value-free signal each TypeScript evidence runner must preserve.
"""

from __future__ import annotations


EVIDENCE_SIGNALS_BY_RUNNER = {
    "phase-requirement-promotion-intake.js": ("phase requirement evidence signal:",),
    "artifact-manifest-promotion-intake.js": (
        "artifact material evidence signal:",
        "runtime grant source evidence signal:",
    ),
    "prompt-run-event-envelope-evidence-comparator.js": ("event envelope comparison signal:",),
    "a2a-runtime-policy-hardening-intake.js": (
        "a2a policy evidence signal:",
        "lifecycleControlBoundary",
    ),
}

EVIDENCE_SIGNAL_BY_RUNNER = {
    runner_name: signals[0]
    for runner_name, signals in EVIDENCE_SIGNALS_BY_RUNNER.items()
}


def all_required_evidence_signals() -> tuple[str, ...]:
    return tuple(
        signal
        for signals in EVIDENCE_SIGNALS_BY_RUNNER.values()
        for signal in signals
    )


def required_evidence_signals_for_command(command: str) -> tuple[str, ...]:
    lowered_command = command.lower()
    for runner_name, signals in EVIDENCE_SIGNALS_BY_RUNNER.items():
        if runner_name in lowered_command:
            return signals
    return ()


def required_evidence_signal_for_command(command: str) -> str | None:
    signals = required_evidence_signals_for_command(command)
    return signals[0] if signals else None
