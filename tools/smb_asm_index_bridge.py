"""Temporary bridge for Python callers of the JavaScript listing index."""
import json
from pathlib import Path
import subprocess


def index_listing(rom_path, asm_path):
    tool = Path(__file__).with_name("smb_asm_index.js")
    text = subprocess.check_output(["node", str(tool), "--rom", str(rom_path),
                                    "--asm", str(asm_path), "--json"], encoding="utf-8")
    result = json.loads(text)
    mismatch = tuple(result["mismatch"]) if result["mismatch"] else None
    return [tuple(row) for row in result["labels"]], [tuple(row) for row in result["unknown"]], mismatch
