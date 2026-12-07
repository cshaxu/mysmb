"""Temporary listing helpers for the remaining Python area-scene route."""
import json
import re
from pathlib import Path
import subprocess


def index_listing(rom_path, asm_path):
    tool = Path(__file__).with_name("smb_asm_index.js")
    text = subprocess.check_output(["node", str(tool), "--rom", str(rom_path),
                                    "--asm", str(asm_path), "--json"], encoding="utf-8")
    result = json.loads(text)
    mismatch = tuple(result["mismatch"]) if result["mismatch"] else None
    return [tuple(row) for row in result["labels"]], [tuple(row) for row in result["unknown"]], mismatch


def check_literal_span(prg, start, end, lines):
    expected = bytearray()
    for raw in lines:
        source = raw.split(";", 1)[0].strip()
        if not source:
            continue
        match = re.fullmatch(r"\.byte\s+(.+)", source, re.IGNORECASE)
        if not match:
            raise ValueError("unexpected directive in enemy data span")
        for token in match[1].split(","):
            token = token.strip()
            if not re.fullmatch(r"\$[0-9a-fA-F]{2}", token):
                raise ValueError("nonliteral enemy data byte")
            expected.append(int(token[1:], 16))
    if len(expected) != end - start or prg[start - 0x8000:end - 0x8000] != expected:
        raise ValueError("enemy data assembly/ROM binding mismatch")
    return bytes(expected)
