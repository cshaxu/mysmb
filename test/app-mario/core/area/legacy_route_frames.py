"""Shared two-record frame reader for the remaining Python routes."""
import struct

RECORD_SIZE = 4 + 2048 + 2048 + 32 + 256 + 14 + 7

def read_frames(path, magic):
    data = path.read_bytes()
    assert data[:8] == magic + bytes([2, 0, 0, 0]), str(path)
    count = struct.unpack_from('<I', data, 8)[0]
    assert count == 2 and len(data) == 12 + count * RECORD_SIZE, str(path)
    return [data[16+i*RECORD_SIZE:16+i*RECORD_SIZE+2048] for i in range(count)]

