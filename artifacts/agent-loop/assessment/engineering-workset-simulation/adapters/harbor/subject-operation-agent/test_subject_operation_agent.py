#!/usr/bin/env python3
"""Regression tests for actor receipt declarations and runtime binding."""

from __future__ import annotations

import asyncio
from pathlib import Path
import unittest

from subject_operation_agent import (
    SubjectTopologyHarborAgent,
    resolve_received_packet_digests,
)


class _DownloadEnvironment:
    def __init__(self, content: bytes) -> None:
        self.content = content
        self.downloads: list[tuple[str, Path]] = []

    async def download_file(self, source_path: str, target_path: Path) -> None:
        self.downloads.append((source_path, target_path))
        target_path.write_bytes(self.content)

    async def exec(self, *args: object, **kwargs: object) -> object:
        raise AssertionError("Subject input bytes must not be transported via exec stdout")


class EnvironmentFileTransferTests(unittest.TestCase):
    def test_reads_provider_neutral_download_bytes(self) -> None:
        agent = object.__new__(SubjectTopologyHarborAgent)
        environment = _DownloadEnvironment(b'{"kind":"manifest"}\n')

        content = asyncio.run(
            agent._read_environment_file(environment, "/opt/input/manifest.json")
        )

        self.assertEqual(content, b'{"kind":"manifest"}\n')
        self.assertEqual(len(environment.downloads), 1)
        self.assertEqual(environment.downloads[0][0], "/opt/input/manifest.json")
        self.assertFalse(environment.downloads[0][1].exists())

    def test_download_failure_is_typed_without_provider_output(self) -> None:
        class FailingEnvironment(_DownloadEnvironment):
            async def download_file(
                self, source_path: str, target_path: Path
            ) -> None:
                raise RuntimeError("provider-private-diagnostic")

        agent = object.__new__(SubjectTopologyHarborAgent)
        with self.assertRaisesRegex(
            RuntimeError,
            "cannot_read_subject_input:/opt/input/manifest.json",
        ) as raised:
            asyncio.run(
                agent._read_environment_file(
                    FailingEnvironment(b""),
                    "/opt/input/manifest.json",
                )
            )
        self.assertNotIn("provider-private-diagnostic", str(raised.exception))


class PacketAcknowledgementTests(unittest.TestCase):
    def setUp(self) -> None:
        self.packets = [
            {"sequence": 7, "packetDigest": "sha256:" + "a" * 64},
            {"sequence": 8, "packetDigest": "sha256:" + "b" * 64},
        ]

    def test_exact_ordered_sequences_resolve_to_runtime_digests(self) -> None:
        self.assertEqual(
            resolve_received_packet_digests(self.packets, [7, 8], "validator"),
            ["sha256:" + "a" * 64, "sha256:" + "b" * 64],
        )

    def test_invalid_declarations_fail_closed(self) -> None:
        invalid = {
            "missing": [7],
            "duplicated": [7, 7],
            "unknown": [7, 9],
            "reordered": [8, 7],
            "wrong_type": ["7", "8"],
        }
        for case, declaration in invalid.items():
            with self.subTest(case=case):
                with self.assertRaisesRegex(
                    RuntimeError,
                    "role_result_received_packet_mismatch:validator",
                ):
                    resolve_received_packet_digests(
                        self.packets,
                        declaration,
                        "validator",
                    )


if __name__ == "__main__":
    unittest.main()
