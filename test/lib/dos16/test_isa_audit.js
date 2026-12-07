'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const repository = path.resolve(__dirname, '../../..');
const tool = path.join(repository, 'tools/Audit-Dos16Isa.js');
const { inspectLine } = require(tool);

function fixture(run) {
    const build = path.join(repository, 'build/isa-audit-unit');
    fs.mkdirSync(build, { recursive: true });
    const directory = fs.mkdtempSync(path.join(build, 'case-'));
    try {
        run(directory);
    } finally {
        fs.rmSync(directory, { recursive: true });
    }
}

function audit(directory, args, valid = true) {
    const target = path.join(directory, 'audit.json');
    const result = spawnSync(process.execPath, [tool, ...args, '--output', target], { encoding: 'utf8' });
    if (result.error) throw result.error;
    if (!valid) {
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, /Missing NE header/);
        assert.equal(fs.existsSync(target), false);
        return;
    }
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(fs.readFileSync(target, 'utf8'));
}

test('opcode prefixes and instruction classification', () => {
    const candidates = [];
    for (const line of ['not an instruction', ' 0: f3 a5    rep movsw', ' 2: 26 89 05 mov %ax,%es:(%di)']) {
        inspectLine(line, 'test', candidates);
    }
    assert.deepEqual(candidates, []);
    for (const line of [' 5: 66 f3 a5 rep movsl', ' 8: 65 67 8b 04 5a mov %gs:(%edx,%ebx,2),%ax',
        ' d: 68 01 00 push $1', ' 10: d9 e8 fld1', ' 12: 0f (bad)']) {
        inspectLine(line, 'test', candidates);
    }
    assert.equal(candidates.length, 5);
    assert.equal(candidates[0].fileOffset, 5);
});

test('reject malformed NE before writing a report', () => fixture(directory => {
    const binary = path.join(directory, 'invalid.exe');
    fs.writeFileSync(binary, Buffer.alloc(128));
    audit(directory, ['--ne', binary], false);
}));

test('retain code after a proven MZ switch table', () => fixture(directory => {
    const code = Buffer.from('3d01007603e90000d1e08bd82effa7110015001600c3c3', 'hex');
    const header = Buffer.alloc(64);
    header.write('MZ');
    header.writeUInt16LE(4, 8);
    const binary = path.join(directory, 'mysmb-dos16.exe');
    fs.writeFileSync(path.join(directory, 'mysmb-dos16.map'), '00000H 00016H 00017H TEST CODE\n');
    const invoke = () => {
        fs.writeFileSync(binary, Buffer.concat([header, code]));
        return audit(directory, ['--directory', directory]);
    };
    const original = invoke();
    assert.equal(original.candidateCount, 0);
    assert.equal(original.provenSwitchTables.length, 1);
    code.writeUInt16LE(0x016a, 21);
    assert.equal(invoke().candidateCount, 1);
    code.writeUInt16LE(17, 17);
    assert.deepEqual(invoke().provenSwitchTables, []);
}));

test('NE flags and map-bound CRT word distinguish data from adjacent code', () => fixture(directory => {
    const data = Buffer.alloc(512);
    data.write('MZ');
    data.writeUInt32LE(64, 60);
    data.write('NE', 64);
    data.writeUInt16LE(2, 64 + 0x1c);
    data.writeUInt16LE(64, 64 + 0x22);
    data.writeUInt16LE(4, 64 + 0x32);
    [16, 2, 0, 2, 20, 2, 1, 2].forEach((value, index) => data.writeUInt16LE(value, 128 + index * 2));
    data.writeUInt16LE(0xcb90, 256);
    data.writeUInt16LE(0x016a, 320);
    const binary = path.join(directory, 'app.exe');
    const invoke = () => {
        fs.writeFileSync(binary, data);
        return audit(directory, ['--ne', binary]);
    };
    const original = invoke();
    assert.deepEqual([original.format, original.codeSegments, original.codeBytes, original.candidateCount],
        ['NE', 1, 2, 0]);
    data.writeUInt16LE(0x016a, 256);
    assert.equal(invoke().candidateCount, 1);
    data.writeUInt16LE(5, 130);
    Buffer.from('ffff6a01cb', 'hex').copy(data, 256);
    fs.writeFileSync(path.join(directory, 'app.map'), '0001:0000       __wflags\n');
    const report = invoke();
    assert.equal(report.candidateCount, 1);
    assert.equal(report.provenRuntimeData.length, 1);
}));
