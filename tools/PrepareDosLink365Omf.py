"""Prepare current OpenNT OMF objects for the bounded DOS LINK 3.65 route.

This rewrites only each module's CODE segment name inside a private build
copy.  Existing DATA, CONST, BSS, FAR_DATA, relocation, and source records
are copied byte-for-byte apart from their enclosing OMF record checksums.
"""
import argparse
import json
import shutil
from pathlib import Path


def checksum(record_type, length, payload):
    return (-sum(bytes((record_type, length & 0xff, length >> 8)) + payload)) & 0xff


def object_for_source(source):
    normalized = source.replace("\\", "/")
    if normalized.startswith("local-rom/") or "/local-rom/" in normalized:
        return Path(normalized).with_suffix(".obj").name
    if "/src/lib/kvm/" in normalized:
        return "kvm_" + Path(normalized).with_suffix(".obj").name
    if "/src/lib/dos16/" in normalized:
        return "dos16_" + Path(normalized).with_suffix(".obj").name
    return normalized.split("/src/app-mario/", 1)[1].replace("/", "_")


def library_members(library):
    data = library.read_bytes()
    if len(data) < 3 or data[0] != 0xf0:
        raise ValueError("expected OMF library: " + str(library))
    page_size = int.from_bytes(data[1:3], "little") + 3
    result = []
    position = page_size
    # Modules begin on LIBHDR-sized pages. Read THEADR records rather than
    # searching arbitrary object bytes for an absolute compiler input path.
    while position < len(data) and data[position] != 0xf1:
        if data[position] not in (0x80, 0x82):
            raise ValueError("expected OMF module header: " + str(library))
        first = position + 3
        if first >= len(data):
            raise ValueError("truncated OMF module header: " + str(library))
        size = data[first]
        header_length = int.from_bytes(data[position + 1:first], "little")
        if size + 2 != header_length or first + header_length > len(data):
            raise ValueError("invalid OMF module name extent: " + str(library))
        source = data[first + 1:first + 1 + size].decode("latin1")
        result.append(source)
        while True:
            if position + 3 > len(data):
                raise ValueError("truncated OMF library record: " + str(library))
            kind = data[position]
            length = int.from_bytes(data[position + 1:position + 3], "little")
            position += 3 + length
            if length < 1 or position > len(data):
                raise ValueError("invalid OMF library record bounds: " + str(library))
            if kind in (0x8a, 0x8b):
                break
        position = ((position + page_size - 1) // page_size) * page_size
    if not result:
        raise ValueError("no source members found in " + str(library))
    return result


def patch_code_name(source, destination, bucket):
    data = source.read_bytes()
    position = 0
    records = []
    text_names = 0
    while position + 3 <= len(data):
        record_type = data[position]
        length = data[position + 1] | (data[position + 2] << 8)
        end = position + 3 + length
        if end > len(data) or length == 0:
            raise ValueError("malformed OMF record in " + str(source))
        payload = bytearray(data[position + 3:end - 1])
        position = end
        if record_type == 0x96:  # LNAMES
            cursor = 0
            replacement = bytearray()
            while cursor < len(payload):
                name_length = payload[cursor]
                cursor += 1
                name = bytes(payload[cursor:cursor + name_length])
                cursor += name_length
                if name.decode("latin1").endswith("_TEXT"):
                    name = ("P%02dTEXT" % bucket).encode("ascii")
                    text_names += 1
                replacement.extend(bytes((len(name),)) + name)
            payload = replacement
        records.append((record_type, payload))
    if position != len(data) or text_names != 1:
        raise ValueError("expected one *_TEXT name in " + str(source))
    with destination.open("wb") as handle:
        for record_type, payload in records:
            length = len(payload) + 1
            handle.write(bytes((record_type, length & 0xff, length >> 8)))
            handle.write(payload)
            handle.write(bytes((checksum(record_type, length, payload),)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--direct", action="append", default=[])
    parser.add_argument("--stack", required=True)
    args = parser.parse_args()
    input_dir = args.input.resolve()
    output_dir = args.output.resolve()
    build = (Path(__file__).resolve().parents[1] / "build").resolve()
    if not output_dir.is_relative_to(build) or output_dir == build or output_dir.parent != input_dir:
        raise ValueError("OMF stage must be a child of its build input directory")
    if output_dir.exists():
        shutil.rmtree(output_dir)
    objects_dir = output_dir / "obj"
    objects_dir.mkdir(parents=True)
    groups = []
    for bucket, library in enumerate(sorted(input_dir.glob("smbgrp??.lib"))):
        members = []
        for index, source in enumerate(library_members(library)):
            original = input_dir / object_for_source(source)
            if not original.is_file():
                raise FileNotFoundError(original)
            staged_name = "G%02d%02d.OBJ" % (bucket, index)
            patch_code_name(original, objects_dir / staged_name, bucket)
            members.append(staged_name)
        groups.append({"library": "L%02d.LIB" % bucket, "members": members})
    if not groups:
        raise ValueError("no smbgrp??.lib libraries under " + str(input_dir))
    direct = []
    for bucket, name in enumerate(args.direct, start=len(groups)):
        original = input_dir / name
        if not original.is_file():
            raise FileNotFoundError(original)
        staged_name = "D%02d.OBJ" % (bucket - len(groups))
        patch_code_name(original, objects_dir / staged_name, bucket)
        direct.append(staged_name)
    stack = input_dir / args.stack
    if not stack.is_file():
        raise FileNotFoundError(stack)
    shutil.copyfile(stack, output_dir / "STK.OBJ")
    manifest = {"groups": groups, "direct": direct, "stack": "STK.OBJ"}
    (output_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="ascii")
    print(json.dumps({"groups": len(groups), "members": sum(len(x["members"]) for x in groups),
                      "direct": len(direct)}, sort_keys=True))


if __name__ == "__main__":
    main()
