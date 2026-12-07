'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { analyze, emit } = require('../../../tools/smb_static_analysis.js');

test('vector roots and call edges in a synthetic program', context => {
    const prg = Buffer.alloc(32768);
    prg.set([0xa9, 1, 0x20, 8, 0x80, 0x4c, 5, 0x80, 0x60]);
    prg.set([0, 0x80, 0, 0x80, 0, 0x80], 0x7ffa);
    const result = analyze(prg);
    assert.deepEqual(result.vectors, { nmi: 0x8000, reset: 0x8000, irq: 0x8000 });
    assert.ok(result.instructions.has(0x8000) && result.instructions.has(0x8008));
    assert.ok(result.edges.has('32770:32776:call'));
    const build = path.resolve(__dirname, '../../../build');
    fs.mkdirSync(build, { recursive: true });
    const directory = fs.mkdtempSync(path.join(build, 'smb-static-'));
    context.after(() => fs.rmSync(directory, { recursive: true }));
    const file = path.join(directory, 'report.txt');
    emit(result, '0'.repeat(64), file);
    assert.match(fs.readFileSync(file, 'ascii'), /^vector-reset=8000$/m);
    assert.match(fs.readFileSync(file, 'ascii'), /^decoded-instructions=4$/m);
});

test('an invalid JumpEngine table target is recorded and traversal terminates', () => {
    const prg = Buffer.alloc(32768);
    prg.set([0x20, 0x04, 0x8e, 0x09, 0x80, 0], 0);
    prg[9] = 0x02;
    prg[0xe04] = 0x60;
    prg.writeUInt16LE(0x8000, 0x7ffc);
    const result = analyze(prg);
    assert.ok(result.invalid.has(0x8009));
    assert.deepEqual(result.dispatchTables, [[0x8000, [0x8009]]]);
    assert.ok(result.edges.has('32768:32777:jump_engine'));
});
