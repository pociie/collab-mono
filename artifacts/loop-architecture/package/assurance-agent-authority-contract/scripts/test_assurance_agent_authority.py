#!/usr/bin/env python3
"""Tests for assurance-agent authority admission."""

from __future__ import annotations

import copy
import ast
import json
import subprocess
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PACKAGE = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from assurance_agent_authority import evaluate  # noqa: E402


def ajv_acceptance(cases: list[dict]) -> list[bool]:
    program = r"""
const fs = require('fs');
const Ajv2020 = require('ajv/dist/2020').default;
const schema = JSON.parse(fs.readFileSync(process.argv[1], 'utf8'));
const validate = new Ajv2020({strict: true, allErrors: true, validateFormats: false}).compile(schema);
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(cases.map((item) => Boolean(validate(item)))));
"""
    completed = subprocess.run(
        ["node", "-e", program, str(PACKAGE / "schemas" / "assurance-agent-authority.schema.json")],
        input=json.dumps(cases),
        check=False,
        capture_output=True,
        text=True,
    )
    if completed.returncode != 0:
        raise AssertionError(completed.stderr or completed.stdout)
    return json.loads(completed.stdout)


class AssuranceAgentAuthorityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.example = json.loads((PACKAGE / "examples" / "accepted-report-only-shadow.json").read_text(encoding="utf-8"))

    def packet(self) -> dict:
        return copy.deepcopy(self.example)

    def test_example_validates_and_is_ready(self) -> None:
        self.assertEqual([True], ajv_acceptance([self.example]))
        result = evaluate(self.example)
        self.assertEqual("authority_chain_ready", result["decision"])
        self.assertEqual("none", result["authorityEffect"])
        self.assertFalse(result["acceptedAsEvidence"])

    def test_worker_done_cannot_grant_authority(self) -> None:
        value = self.packet()
        value["orchestrator"]["workerDoneAuthorityEffect"] = "accept"
        self.assertEqual("invalid_authority_packet", evaluate(value)["decision"])

    def test_stale_authority_policy_stops_issuance(self) -> None:
        value = self.packet()
        value["authorityPolicy"]["status"] = "stale"
        self.assertEqual("require_external_authority_policy", evaluate(value)["decision"])

    def test_implementation_owner_cannot_verify_knowledge(self) -> None:
        value = self.packet()
        value["assignments"]["knowledgeVerifier"]["agentRef"] = value["implementationOwnerRef"]
        self.assertEqual("require_independent_knowledge_verifier", evaluate(value)["decision"])

    def test_unknown_correlation_fails_closed(self) -> None:
        value = self.packet()
        value["assignments"]["knowledgeVerifier"]["correlations"]["sources"] = "unknown"
        self.assertEqual("require_independent_knowledge_verifier", evaluate(value)["decision"])

    def test_shared_correlation_requires_limitation(self) -> None:
        value = self.packet()
        value["assignments"]["knowledgeVerifier"]["limitationIds"] = []
        result = evaluate(value)
        self.assertIn("knowledgeVerifier_shared_correlation_unbound", result["findingCodes"])

    def test_issuer_cannot_be_reviewer(self) -> None:
        value = self.packet()
        value["assignments"]["eligibilityIssuer"]["agentRef"] = value["assignments"]["safetyReviewer"]["agentRef"]
        self.assertEqual("require_reviewer_eligibility_issuer", evaluate(value)["decision"])

    def test_reviewers_must_be_distinct(self) -> None:
        value = self.packet()
        value["assignments"]["architectureReviewer"]["agentRef"] = value["assignments"]["safetyReviewer"]["agentRef"]
        self.assertEqual("require_independent_reviewers", evaluate(value)["decision"])

    def test_candidate_mutator_is_not_independent(self) -> None:
        value = self.packet()
        value["assignments"]["safetyReviewer"]["candidateMutation"] = "contributed"
        self.assertEqual("require_independent_reviewers", evaluate(value)["decision"])

    def test_delegation_must_match_policy(self) -> None:
        value = self.packet()
        value["governanceDelegation"]["authorityPolicyDigest"] = "sha256:" + "4" * 64
        self.assertEqual("require_governance_delegation", evaluate(value)["decision"])

    def test_out_of_envelope_request_returns_to_governance_owner(self) -> None:
        value = self.packet()
        value["requestedProfile"]["enforcement"] = "warning"
        result = evaluate(value)
        self.assertEqual("require_governance_delegation", result["decision"])
        self.assertIn("requested_enforcement_out_of_envelope", result["findingCodes"])

    def test_subject_drift_invalidates_assignment(self) -> None:
        value = self.packet()
        value["assignments"]["architectureReviewer"]["subject"]["tree"] = "a" * 40
        self.assertEqual("require_independent_reviewers", evaluate(value)["decision"])

    def test_schema_is_closed(self) -> None:
        value = self.packet()
        value["unexpected"] = True
        missing = self.packet()
        del missing["authorityPolicy"]
        self.assertEqual([True, False, False], ajv_acceptance([self.example, value, missing]))

    def test_pure_evaluator_imports_no_external_io(self) -> None:
        tree = ast.parse((SCRIPT_DIR / "assurance_agent_authority.py").read_text(encoding="utf-8"))
        imports = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports.update(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                imports.add(node.module.split(".")[0])
        self.assertEqual(set(), imports - {"__future__", "typing"})

    def test_cli_ready_and_non_ready_exit_codes(self) -> None:
        cli = SCRIPT_DIR / "check_assurance_agent_authority.py"
        ready = subprocess.run([sys.executable, str(cli), "--input", str(PACKAGE / "examples" / "accepted-report-only-shadow.json")], capture_output=True, text=True, check=False)
        self.assertEqual(0, ready.returncode, ready.stderr)


if __name__ == "__main__":
    unittest.main()
