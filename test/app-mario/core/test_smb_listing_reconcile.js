'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { reconcile } = require('../../../tools/smb_prg_reports.js');

test('a unique opcode sequence identifies a displaced label', () => {
    const bytes = [[0xa9, 2], [0x60, 1], [0xea, 1], [0xea, 1], [0xea, 1], [0xea, 1], [0xea, 1]];
    const source = { labels: [[0x8000, 'Start', 1]], instructions: [] };
    const instructions = new Map();
    let address = 0x8000;
    for (const [opcode, size] of bytes) {
        source.instructions.push([address, opcode, size]);
        instructions.set(address + 0x20, { opcode, size });
        address += size;
    }
    assert.deepEqual(reconcile(source, { instructions }), [[0x8000, 0x8020, 0x20, 'Start', 1]]);
    for (const [pc, opcode, size] of source.instructions) instructions.set(pc + 0x40, { opcode, size });
    assert.deepEqual(reconcile(source, { instructions }), []);
});
