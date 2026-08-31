# Phase 10: Purpose Classes And Native Bindings

- Status: completed

## Objective

Add `management` and `inspection` purpose classes and express deterministic
Checker and lifecycle Hook selection as Loop-local bindings.

## Exit Evidence

- schema and checker accept the new purpose classes;
- management/inspection Loops require local Checker and actual Hook bindings;
- foreign Checker refs and Hook compatibility routes fail tests.
