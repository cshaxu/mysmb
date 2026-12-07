'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const repository = path.resolve(__dirname, '../..');
const [requested, cmake, lockHelper] = process.argv.slice(2);
const build = fs.realpathSync(path.join(repository, 'build'));
const output = path.resolve(requested);
const relative = path.relative(build, output);
assert(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..');
const products = path.join(output, 'products');
fs.mkdirSync(products, { recursive: true });
assert.equal(fs.realpathSync(output), output);
const digest = data => createHash('sha256').update(data).digest('hex');

const pure = Buffer.alloc(128);
pure.write('MZ');
for (const [offset, value] of [[2, 128], [4, 1], [8, 4], [10, 2], [12, 3], [24, 64]]) {
    pure.writeUInt16LE(value, offset);
}
for (let index = 0; index < 64; index++) pure[64 + index] = index;
const hybrid = Buffer.concat([pure, Buffer.alloc(64)]);
hybrid.writeUInt32LE(128, 60);
hybrid.write('NE', 128);
const pe = Buffer.alloc(128);
pe.write('MZ');
pe.writeUInt32LE(64, 60);
pe.write('PE\0\0', 64);
pe.writeUInt16LE(0x14c, 68);
const pe64 = Buffer.from(pe);
pe64.writeUInt16LE(0x8664, 68);
const inputs = { Dos16Executable: pure, Win16Executable: hybrid, Win32Executable: pe,
    Win64Executable: pe64, Dos86Executable: pure, Win86Executable: hybrid };
const paths = {};
for (const [name, bytes] of Object.entries(inputs)) {
    paths[name] = path.join(output, name + '.exe');
    fs.writeFileSync(paths[name], bytes);
}
function receipt(bytes, format, candidateCount = 0) {
    return JSON.stringify({ binarySha256: digest(bytes), format, candidateCount, codeSegments: 1, codeBytes: 64 });
}
for (const [name, bytes, format] of [['Dos86IsaReceipt', pure, 'MZ'], ['Win86IsaReceipt', hybrid, 'NE']]) {
    paths[name] = path.join(output, name + '.json');
    fs.writeFileSync(paths[name], receipt(bytes, format));
}
for (const name of ['Win32BuildDirectory', 'Win64BuildDirectory']) {
    const dir = paths[name] = path.join(output, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'CMakeCache.txt'), 'MYSMB_ROM_PATH:FILEPATH=private-input.nes\n');
    fs.writeFileSync(path.join(dir, 'build.ninja'), 'MYSMB_LOCAL_TITLE=1\n');
}
function invoke(expected, { defaults, destination = products, lock, ...replacements } = {}) {
    const settings = { ...(defaults ? { BuildRoot: defaults } : paths), ...replacements, OutputDirectory: destination };
    const args = Object.entries(settings).map(([name, value]) => '-D' + name + '=' + value);
    args.push('-P', path.join(repository, 'tools/Package-MySMB.cmake'));
    // These fixed fixture paths cannot contain quotes on Windows. None end in a backslash.
    const command = [cmake, ...args].map(value => '"' + value + '"').join(' ');
    const result = lock
        ? spawnSync(lockHelper, [lock, command], { encoding: 'utf8', timeout: 22000, windowsHide: true })
        : spawnSync(cmake, args, { encoding: 'utf8', timeout: 20000, windowsHide: true });
    if (result.error) throw result.error;
    assert.equal(result.status === 0, expected, result.stdout + result.stderr);
    return result;
}

const defaults = path.join(output, 'default-build');
const defaultPaths = {
    '16c/mysmb-dos16.exe': 'Dos16Executable', '16w/mysmb16.exe': 'Win16Executable',
    '86c/mysmb-dos16.exe': 'Dos86Executable', '86w/mysmb16.exe': 'Win86Executable',
    '86c/isa.json': 'Dos86IsaReceipt', '86w/isa.json': 'Win86IsaReceipt',
    'ninja-ccache-x86-release/src/app-mario/mysmb-win32-x86.exe': 'Win32Executable',
    'ninja-ccache-x64-release/src/app-mario/mysmb-win32-x64.exe': 'Win64Executable',
};
for (const [file, source] of Object.entries(defaultPaths)) {
    const target = path.join(defaults, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(paths[source], target);
}
for (const [width, name] of [['x86', 'Win32BuildDirectory'], ['x64', 'Win64BuildDirectory']]) {
    for (const file of fs.readdirSync(paths[name])) {
        fs.copyFileSync(path.join(paths[name], file), path.join(defaults, 'ninja-ccache-' + width + '-release', file));
    }
}
const files = ['mysmb16c.exe', 'mysmb16w.exe', 'mysmb32.exe', 'mysmb64.exe', 'mysmb86c.exe', 'mysmb86w.exe'];
const asset = file => path.join(products, file);
fs.writeFileSync(asset('mysmb16.exe'), 'retired alias');
invoke(true, { defaults });
for (const [index, bytes] of Object.values(inputs).entries()) assert.deepEqual(fs.readFileSync(asset(files[index])), bytes);
assert(!fs.existsSync(asset('mysmb16.exe')));
fs.unlinkSync(path.join(defaults, '86w/isa.json'));
invoke(false, { defaults });
invoke(true, { defaults, Win86IsaReceipt: paths.Win86IsaReceipt });
invoke(true);
for (const file of files.slice(1)) fs.writeFileSync(asset(file), 'old ' + file);
fs.unlinkSync(asset(files[0]));
const failure = invoke(false, { lock: asset('mysmb86w.exe') });
assert.match(failure.stderr, /Replacement of mysmb86w\.exe failed/);
assert(!fs.existsSync(asset(files[0])));
for (const file of files.slice(1)) assert.equal(fs.readFileSync(asset(file), 'utf8'), 'old ' + file);
const invalid = path.join(output, 'output-is-a-file');
fs.writeFileSync(invalid, 'preserve me');
invoke(false, { destination: invalid });
assert.equal(fs.readFileSync(invalid, 'utf8'), 'preserve me');
invoke(true);
const badReceipt = path.join(output, 'bad-isa.json');
fs.writeFileSync(badReceipt, receipt(pure, 'MZ', 1));
const changed = Buffer.from(hybrid);
changed[64] ^= 1;
const mismatch = path.join(output, 'mismatch.exe');
fs.writeFileSync(mismatch, changed);
for (const replacements of [
    { Dos86IsaReceipt: paths.Win86IsaReceipt }, { Win86Executable: paths.Win32Executable },
    { Dos86IsaReceipt: badReceipt }, { Dos16Executable: paths.Win16Executable },
    { Win16Executable: paths.Dos16Executable }, { Dos16Executable: paths.Win32Executable },
    { Win32Executable: paths.Win64Executable }, { Win64Executable: path.join(output, 'missing.exe') },
    { Win16Executable: mismatch },
]) invoke(false, replacements);
const truncated = path.join(output, 'truncated.exe');
fs.writeFileSync(truncated, 'MZ');
invoke(false, { Dos16Executable: truncated });
fs.writeFileSync(truncated, hybrid.subarray(0, 130));
invoke(false, { Win16Executable: truncated });
const ninja = path.join(paths.Win32BuildDirectory, 'build.ninja');
fs.writeFileSync(ninja, 'no resources\n');
invoke(false);
fs.writeFileSync(ninja, 'MYSMB_LOCAL_TITLE=1\n');
fs.writeFileSync(path.join(paths.Win32BuildDirectory, 'CMakeCache.txt'), 'no resource binding\n');
invoke(false);
console.log('Six-product packaging: positive, negative and rollback joins passed');
