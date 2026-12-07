'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { audit, checkLiteralSpan, recordLayout } = require('../../../tools/smb_enemy_data_audit.js');

test('enemy record framing and terminator placement', () => {
    const layout = data => recordLayout(Buffer.from(data));
    assert.deepEqual(layout([0x21, 7, 0x0f, 4, 0x3e, 2, 0x45, 255]),
        { counts: { ordinary: 1, page: 1, destination: 1 }, destinations: [[4, 2, 0x45]] });
    assert.deepEqual(layout([255]), { counts: { ordinary: 0, page: 0, destination: 0 }, destinations: [] });
    assert.equal(layout([0x21, 255, 255]).counts.ordinary, 1);
    assert.equal(recordLayout(Buffer.from([1, 2, 255, 3, 4, 255]), true).counts.ordinary, 1);
    assert.equal(recordLayout(Buffer.from([255, 3, 4, 255]), true).counts.ordinary, 0);
    for (const values of [[], [1], [1, 2], [14, 1, 255], [14, 1, 2], [255, 0]]) {
        assert.throws(() => layout(values), Error, String(values));
    }
});

test('literal storage must exactly match the indexed PRG slice', () => {
    const listing = ['; synthetic', '.byte $21, $07 ; item', '.byte $ff'];
    const data = Buffer.from([0x21, 7, 255]);
    assert.deepEqual(checkLiteralSpan(data, 0x8000, 0x8003, listing), data);
    assert.throws(() => checkLiteralSpan(Buffer.from([0x21, 8, 255]), 0x8000, 0x8003, listing));
    assert.throws(() => checkLiteralSpan(data, 0x8000, 0x8002, listing));
    assert.throws(() => checkLiteralSpan(data, 0x8000, 0x8003, ['.byte mystery']));
    assert.throws(() => checkLiteralSpan(data, 0x8000, 0x8003, ['.word $0721']));
});

function writeFixture(directory) {
    const families = [['Castle', 6], ['Ground', 22], ['Underground', 3], ['Water', 3]];
    const names = families.flatMap(([family, count]) =>
        Array.from({ length: count }, (_, index) => 'E_' + family + 'Area' + (index + 1)));
    const bodies = Object.fromEntries(names.map(name => [name, [255]]));
    bodies.E_GroundArea9 = [0x21, 7];
    bodies.E_WaterArea1 = [14, 0, 0, 255];
    let cursor = 0x8048;
    const addresses = new Map();
    for (const [name, data] of Object.entries(bodies)) {
        addresses.set(name, cursor);
        cursor += data.length;
    }
    const tables = [
        ['EnemyAddrHOffsets', ['Water', 'Ground', 'Underground', 'Castle'].map(family =>
            names.indexOf('E_' + family + 'Area1'))],
        ['EnemyDataAddrLow', names.map(name => addresses.get(name) & 255)],
        ['EnemyDataAddrHigh', names.map(name => addresses.get(name) >> 8)],
        ...Object.entries(bodies), ['L_CastleArea1', [0]],
    ];
    const image = Buffer.alloc(40976);
    image.set([78, 69, 83, 26, 2, 1]);
    const lines = ['.org $8000'];
    cursor = 16;
    for (const [name, data] of tables) {
        lines.push(name + ':', '.byte ' + data.map(byte => '$' + byte.toString(16).padStart(2, '0')).join(','));
        image.set(data, cursor);
        cursor += data.length;
    }
    const rom = path.join(directory, 'synthetic.nes');
    const asm = path.join(directory, 'synthetic.asm');
    fs.writeFileSync(rom, image);
    fs.writeFileSync(asm, lines.join('\n') + '\n');
    return { image, rom, asm };
}

test('34 pointer families resolve and the empty stream can share its terminator', () => {
    const build = path.resolve(__dirname, '../../../build');
    fs.mkdirSync(build, { recursive: true });
    const directory = fs.mkdtempSync(path.join(build, 'enemy-audit-'));
    try {
        const { image, rom, asm } = writeFixture(directory);
        const result = audit(rom, asm);
        assert.equal(result.pointersChecked, 34);
        assert.equal(result.completeNodes, 0);
        const shared = result.streams.find(stream => stream.label === 'E_GroundArea9');
        assert.equal(shared.bytes, 3);
        assert.equal(shared.storageBytes, 2);
        assert.deepEqual(shared.sharedLabels, ['E_GroundArea10']);
        for (const offset of [16, 20, 54, 16 + 0x48]) {
            const altered = Buffer.from(image);
            altered[offset] ^= 1;
            fs.writeFileSync(rom, altered);
            assert.throws(() => audit(rom, asm), Error, 'Offset ' + offset);
        }
    } finally {
        fs.rmSync(directory, { recursive: true });
    }
});
