'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { layout } = require('../../../tools/smb_listing_layout.js');

test('symbolic operands, labels and directives preserve listing addresses', context => {
    const build = path.resolve(__dirname, '../../../build');
    fs.mkdirSync(build, { recursive: true });
    const directory = fs.mkdtempSync(path.join(build, 'smb-layout-'));
    context.after(() => fs.rmSync(directory, { recursive: true }));
    const listing = path.join(directory, 'synthetic.asm');
    fs.writeFileSync(listing,
        'RAM = $04\n.org $8000\nStart: lda RAM\n jsr Target\n.db $01,$02\nTarget: rts\n');
    const result = layout(listing);
    assert.deepEqual(result.labels, [[0x8000, 'Start', 3], [0x8007, 'Target', 6]]);
    assert.deepEqual(result.instructions.map(row => row.slice(0, 3)),
        [[0x8000, 0xa5, 2], [0x8002, 0x20, 3], [0x8007, 0x60, 1]]);
    assert.deepEqual(result.data, [[0x8005, 2, 5]]);
});
