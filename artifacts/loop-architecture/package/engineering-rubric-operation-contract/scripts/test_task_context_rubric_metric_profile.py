#!/usr/bin/env python3
"""Adversarial tests for task-context rubric metric profiles."""

import copy
import json
from pathlib import Path

from check_task_context_rubric_metric_profile import (
    DEFAULT_EOM,
    DEFAULT_POLICY,
    digest_value,
    load_json,
    validate_record,
)


PACKAGE = Path(__file__).resolve().parent.parent
EXAMPLE = PACKAGE / "examples" / "task-context-rubric-metric-profile.example.json"


def reseal(record):
    record["integrity"]["digest"] = digest_value(record)
    return record


def codes(record, policy):
    return {item["code"] for item in validate_record(record, policy, DEFAULT_EOM)}


def require(code, record, policy):
    observed = codes(reseal(record), policy)
    assert code in observed, "%s not in %s" % (code, sorted(observed))


def run():
    policy = load_json(DEFAULT_POLICY)
    base = load_json(EXAMPLE)
    assert not validate_record(base, policy, DEFAULT_EOM), "tracked example must validate"

    ttl = copy.deepcopy(base)
    ttl["scope"]["expiresAt"] = "2026-09-10T00:00:00Z"
    ttl["lifecycle"]["expiresAt"] = ttl["scope"]["expiresAt"]
    require("profile_ttl", ttl, policy)

    categories = copy.deepcopy(base)
    categories["goalCategoryComparisons"].pop()
    require("category_set", categories, policy)

    protected_personalization = copy.deepcopy(base)
    metric = next(item for item in protected_personalization["metricDefinitions"] if item["metricId"] == "task.presentation.detail_depth")
    metric["goalIds"] = ["SEC-02"]
    require("personalization_protected_goal", protected_personalization, policy)

    eligibility = copy.deepcopy(base)
    eligibility["goalCategoryComparisons"][0]["eligibility"] = "fail"
    require("eligibility_mismatch", eligibility, policy)

    adaptive = copy.deepcopy(base)
    adaptive["preference"]["mode"] = "adaptive_shadow"
    adaptive["preference"]["pairwise"] = []
    require("mechanism_mismatch", adaptive, policy)
    require("adaptive_evidence", adaptive, policy)

    sensitive = copy.deepcopy(base)
    sensitive["rawPrompt"] = "do not store"
    require("sensitive_field", sensitive, policy)

    source = copy.deepcopy(base)
    source["metricDefinitions"][0]["sourceSignalIds"] = ["signal:missing"]
    require("metric_signal", source, policy)

    activity = copy.deepcopy(base)
    metric = next(item for item in activity["metricDefinitions"] if item["metricId"] == "task.maintenance.change_boundary")
    old_id = metric["metricId"]
    metric["metricId"] = "task.commit_count.productivity"
    for category in activity["goalCategoryComparisons"]:
        category["metricIds"] = [metric["metricId"] if item == old_id else item for item in category["metricIds"]]
    for observation in activity["observations"]:
        if observation["metricId"] == old_id:
            observation["metricId"] = metric["metricId"]
    require("activity_as_value", activity, policy)

    stale_eom = copy.deepcopy(base)
    stale_eom["bindings"]["eomDigest"] = "sha256:" + "0" * 64
    require("eom_binding", stale_eom, policy)

    print("task-context rubric metric profile tests: passed")


if __name__ == "__main__":
    run()
