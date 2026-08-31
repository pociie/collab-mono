#!/usr/bin/env python3
"""Regression tests for the reusable Agent Skill shape checker."""

from __future__ import annotations

import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).with_name("check_skill_shape.py")
SPEC = importlib.util.spec_from_file_location("check_skill_shape", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class SkillShapeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def write_skill(self, name: str, text: str) -> Path:
        skill = self.root / name
        skill.mkdir()
        (skill / "SKILL.md").write_text(text, encoding="utf-8")
        return skill

    def test_accepts_single_character_name_and_portable_optional_frontmatter(self) -> None:
        skill = self.write_skill(
            "a",
            """---
name: a
description: Analyzes one artifact. Use when validating a bounded artifact.
license: Apache-2.0
compatibility: Requires Python 3
metadata:
  owner: example
---

# A

Validate the artifact.
""",
        )
        report = MODULE.check_skill(skill)
        self.assertEqual([], report["issues"])
        self.assertEqual([], report["warnings"])

    def test_rejects_consecutive_hyphens_and_long_description(self) -> None:
        description = "Use when checking a skill. " + ("x" * 1024)
        skill = self.write_skill(
            "bad--name",
            f"---\nname: bad--name\ndescription: {description}\n---\n\n# Invalid\n",
        )
        report = MODULE.check_skill(skill)
        self.assertTrue(any("invalid skill name" in issue for issue in report["issues"]))
        self.assertTrue(any("exceeds 1024" in issue for issue in report["issues"]))

    def test_reports_unlinked_reference_and_undiscoverable_script(self) -> None:
        skill = self.write_skill(
            "resource-check",
            """---
name: resource-check
description: Checks resources. Use when auditing a Skill package.
---

# Resource Check
""",
        )
        (skill / "references").mkdir()
        (skill / "references" / "guide.md").write_text("# Guide\n", encoding="utf-8")
        (skill / "scripts").mkdir()
        script = skill / "scripts" / "check.py"
        script.write_text("#!/usr/bin/env python3\n", encoding="utf-8")
        report = MODULE.check_skill(skill)
        self.assertTrue(any("not linked directly" in warning for warning in report["warnings"]))
        self.assertTrue(any("not discoverable" in warning for warning in report["warnings"]))
        self.assertTrue(any("not executable" in warning for warning in report["warnings"]))

    def test_detects_secret_indicator(self) -> None:
        skill = self.write_skill(
            "secret-check",
            """---
name: secret-check
description: Checks secret handling. Use when auditing Skill source.
---

# Secret Check

Example: """ + "sk-" + ("1" * 30) + """
""",
        )
        report = MODULE.check_skill(skill)
        self.assertTrue(any("openai_api_key" in issue for issue in report["issues"]))

    def test_collection_aggregates_direct_child_skills(self) -> None:
        for name in ("first", "second"):
            self.write_skill(
                name,
                f"---\nname: {name}\ndescription: Performs {name}. Use when {name} is requested.\n---\n\n# {name}\n",
            )
        report = MODULE.check_collection(self.root)
        self.assertEqual(2, report["summary"]["skillCount"])
        self.assertEqual(0, report["summary"]["issueCount"])


if __name__ == "__main__":
    unittest.main()
