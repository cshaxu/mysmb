"""Mario delivery contract; synthetic, independently authored headers only."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    repository = Path(__file__).resolve().parents[2]
    output = args.output.resolve()
    output.relative_to(repository / 'build')
    output.mkdir(parents=True, exist_ok=True)
    products = output / 'products'
    products.mkdir(exist_ok=True)

    def word(data, offset, value):
        struct.pack_into('<H', data, offset, value)

    pure = bytearray(128)
    pure[:2] = b'MZ'
    for offset, value in ((2, 128), (4, 1), (8, 4), (10, 2), (12, 3), (24, 64)):
        word(pure, offset, value)
    pure[64:] = bytes(range(64))
    hybrid = bytearray(pure) + bytearray(64)
    struct.pack_into('<I', hybrid, 60, 128)
    hybrid[128:130] = b'NE'
    pe = bytearray(128)
    pe[:2] = b'MZ'
    struct.pack_into('<I', pe, 60, 64)
    pe[64:68] = b'PE\0\0'
    word(pe, 68, 0x14c)
    pe64 = bytearray(pe)
    word(pe64, 68, 0x8664)
    inputs = {'Dos16Executable': pure, 'Win16Executable': hybrid,
              'Win32Executable': pe, 'Win64Executable': pe64,
              'Dos86Executable': pure, 'Win86Executable': hybrid}
    paths = {}
    for name, data in inputs.items():
        paths[name] = output / (name + '.exe')
        paths[name].write_bytes(data)
    for name, product, kind in [('Dos86IsaReceipt', 'Dos86Executable', 'MZ'),
                                 ('Win86IsaReceipt', 'Win86Executable', 'NE')]:
        paths[name] = output / (name + '.json')
        paths[name].write_text(json.dumps(dict(binarySha256=hashlib.sha256(inputs[product]).hexdigest(),
            format=kind, candidateCount=0, codeSegments=1, codeBytes=64)))
    for name in ('Win32BuildDirectory', 'Win64BuildDirectory'):
        paths[name] = output / name
        paths[name].mkdir(exist_ok=True)
        (paths[name] / 'CMakeCache.txt').write_text('MYSMB_ROM_PATH:FILEPATH=private-input.nes\n')
        (paths[name] / 'build.ninja').write_text('MYSMB_LOCAL_TITLE=1\n')

    def invoke(expected, *, defaults=None, destination=products, **replacements):
        command = ['cmake']
        arguments = dict(paths, **replacements) if defaults is None else dict(BuildRoot=defaults, **replacements)
        for name, value in arguments.items():
            command.append(f'-D{name}={value}')
        command.extend([f'-DOutputDirectory={destination}', '-P',
                        str(repository / 'tools/Package-MySMB.cmake')])
        result = subprocess.run(command, capture_output=True, text=True, timeout=20)
        assert (result.returncode == 0) == expected, result.stdout + result.stderr
        return result

    # The standard build driver supplies no input overrides. Exercise its
    # exact file layout independently of the publication table.
    defaults = output / 'default-build'
    default_paths = {
        '16c/mysmb-dos16.exe': 'Dos16Executable',
        '16w/mysmb16.exe': 'Win16Executable',
        '86c/mysmb-dos16.exe': 'Dos86Executable',
        '86w/mysmb16.exe': 'Win86Executable',
        '86c/isa.json': 'Dos86IsaReceipt',
        '86w/isa.json': 'Win86IsaReceipt',
        'ninja-ccache-x86-release/src/app-mario/mysmb-win32-x86.exe': 'Win32Executable',
        'ninja-ccache-x64-release/src/app-mario/mysmb-win32-x64.exe': 'Win64Executable',
    }
    for relative, source in default_paths.items():
        target = defaults / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(paths[source].read_bytes())
    for width, name in [('x86', 'Win32BuildDirectory'), ('x64', 'Win64BuildDirectory')]:
        for entry in paths[name].iterdir():
            (defaults / f'ninja-ccache-{width}-release' / entry.name).write_bytes(entry.read_bytes())

    (products / 'mysmb16.exe').write_bytes(b'retired alias')
    invoke(True, defaults=defaults)
    for name, source in zip(('mysmb16c.exe', 'mysmb16w.exe', 'mysmb32.exe', 'mysmb64.exe', 'mysmb86c.exe', 'mysmb86w.exe'), inputs):
        assert (products / name).read_bytes() == inputs[source]
    assert not (products / 'mysmb16.exe').exists()
    default_receipt = defaults / '86w/isa.json'
    default_receipt.unlink()
    invoke(False, defaults=defaults)
    invoke(True, defaults=defaults, Win86IsaReceipt=paths['Win86IsaReceipt'])
    invoke(True)
    # The last target is locked after the first five can be replaced.
    # Distinct old bytes distinguish actual rollback from a mixed release.
    import ctypes
    from ctypes import wintypes
    create_file = ctypes.windll.kernel32.CreateFileW
    create_file.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                            ctypes.c_void_p, wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
    create_file.restype = wintypes.HANDLE
    close_handle = ctypes.windll.kernel32.CloseHandle
    close_handle.argtypes = [wintypes.HANDLE]
    previous = {p: b'old ' + p.name.encode() for p in products.glob('mysmb*.exe')}
    for path, data in previous.items():
        path.write_bytes(data)
    first = products / 'mysmb16c.exe'
    first.unlink()
    del previous[first]
    handle = create_file(str(products / 'mysmb86w.exe'), 0x80000000, 1, None, 3, 0, None)
    assert handle not in (None, ctypes.c_void_p(-1).value)
    try:
        result = invoke(False)
        assert 'Replacement of mysmb86w.exe failed' in result.stderr, result.stdout + result.stderr
    finally:
        close_handle(handle)
    assert {p: p.read_bytes() for p in products.glob('mysmb*.exe')} == previous
    invalid_output = output / 'output-is-a-file'
    invalid_output.write_text('preserve me')
    invoke(False, destination=invalid_output)
    assert invalid_output.read_text() == 'preserve me'
    invoke(True)
    invoke(False, Dos86IsaReceipt=paths['Win86IsaReceipt'])
    invoke(False, Win86Executable=paths['Win32Executable'])
    bad_receipt = output / 'bad-isa.json'
    bad_receipt.write_text(json.dumps(dict(binarySha256=hashlib.sha256(pure).hexdigest(),
        format='MZ', candidateCount=1, codeSegments=1, codeBytes=64)))
    invoke(False, Dos86IsaReceipt=bad_receipt)
    invoke(False, Dos16Executable=paths['Win16Executable'])
    invoke(False, Win16Executable=paths['Dos16Executable'])
    invoke(False, Dos16Executable=paths['Win32Executable'])
    invoke(False, Win32Executable=paths['Win64Executable'])
    invoke(False, Win64Executable=output / 'missing.exe')
    changed = bytearray(hybrid)
    changed[64] ^= 1
    mismatch = output / 'mismatch.exe'
    mismatch.write_bytes(changed)
    invoke(False, Win16Executable=mismatch)
    truncated = output / 'truncated.exe'
    truncated.write_bytes(b'MZ')
    invoke(False, Dos16Executable=truncated)
    truncated.write_bytes(hybrid[:130])
    invoke(False, Win16Executable=truncated)
    (paths['Win32BuildDirectory'] / 'build.ninja').write_text('no resources\n')
    invoke(False)
    (paths['Win32BuildDirectory'] / 'build.ninja').write_text('MYSMB_LOCAL_TITLE=1\n')
    (paths['Win32BuildDirectory'] / 'CMakeCache.txt').write_text('no resource binding\n')
    invoke(False)
    print('Six-product packaging: positive, negative and rollback joins passed')


if __name__ == '__main__':
    main()
