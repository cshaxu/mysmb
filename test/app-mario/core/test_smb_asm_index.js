'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const root = path.resolve(__dirname, '../../..');
const { generate, indexListing } = require(path.join(root, 'tools/smb_asm_index.js'));

function fixture(run) {
    const build = path.join(root, 'build');
    fs.mkdirSync(build, { recursive: true });
    const folder = fs.mkdtempSync(path.join(build, 'asm-index-'));
    const rom = path.join(folder, 'synthetic.nes');
    const asm = path.join(folder, 'synthetic.asm');
    const output = path.join(folder, 'symbols.txt');
    const image = Buffer.alloc(40976);
    image.set([78, 69, 83, 26, 2, 1]);
    try {
        run({ image, rom, asm, output });
    } finally {
        fs.rmSync(folder, { recursive: true });
    }
}

test('labels and data continuation preserve exact PC', () => fixture(({ image, rom, asm, output }) => {
    image.set([0x78, 0x10, 0xfe, 0, 0, 0x60], 16);
    fs.writeFileSync(rom, image);
    fs.writeFileSync(asm, ['.org $8000', 'Start: sei', 'Loop: bpl Loop', '.db $00', '+ $00', 'AfterData: rts', ''].join(os.EOL));
    assert.deepEqual(generate(rom, asm, output),
        { labels: [['Start', 0x8000, 2], ['Loop', 0x8001, 3], ['AfterData', 0x8005, 6]], unknown: [], mismatch: null });
    assert.match(fs.readFileSync(output, 'utf8'), /^8001 Loop line=3$/m);
}));

test('inline data, words, hex and alias addresses', () => fixture(({ image, rom, asm }) => {
    image.set([1, 2, 3, 4, 5, 6, 7, 8, 9, 0x60], 16);
    fs.writeFileSync(rom, image);
    fs.writeFileSync(asm, ['.org $8000', 'First: .byte $01,$02', 'Alias:', 'Second: .db $03',
        'Words: .word $0504', 'More: .dw $0706', 'Hex: .hex 0809', 'End: rts', ''].join('\n'));
    assert.deepEqual(indexListing(rom, asm), {
        labels: [['First', 0x8000, 2], ['Alias', 0x8002, 3], ['Second', 0x8002, 4],
            ['Words', 0x8003, 5], ['More', 0x8005, 6], ['Hex', 0x8007, 7], ['End', 0x8009, 8]],
        unknown: [], mismatch: null,
    });
}));

test('partial evidence and out-of-PRG rejection', () => fixture(({ image, rom, asm, output }) => {
    fs.writeFileSync(rom, image);
    fs.writeFileSync(asm, '.org $8000\n.unknown ignored\nStart: sei\nNeverRead: rts\n');
    assert.deepEqual(generate(rom, asm, output), {
        labels: [['Start', 0x8000, 3]], unknown: [[2, '.unknown ignored']], mismatch: [3, 0x8000, 'sei', 0],
    });
    assert.match(fs.readFileSync(output, 'utf8'), /mismatch=line=3,cpu=8000,mnemonic=sei,opcode=00/);
    fs.writeFileSync(asm, '.org $7FFF\nStart: sei\n');
    assert.throws(() => indexListing(rom, asm), /outside NROM PRG/);
}));
