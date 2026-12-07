"""Read iNES NROM for the remaining Python research tools."""

HEADER_SIZE = 16
PRG_SIZE = 32 * 1024
CHR_SIZE = 8 * 1024


def read_nrom(path):
    image = path.read_bytes()
    if len(image) != HEADER_SIZE + PRG_SIZE + CHR_SIZE:
        raise ValueError("expected a 32 KiB PRG plus 8 KiB CHR iNES image")
    if image[:4] != b"NES\x1a":
        raise ValueError("missing iNES signature")
    if image[4] != 2 or image[5] != 1:
        raise ValueError("expected iNES PRG=2 and CHR=1")
    if (image[6] >> 4) != 0 or (image[7] & 0xF0) != 0:
        raise ValueError("only Mapper 0/NROM is supported")
    return image[HEADER_SIZE:HEADER_SIZE + PRG_SIZE], image[HEADER_SIZE + PRG_SIZE:]

