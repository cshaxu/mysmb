'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { readNrom } = require('./smb_asm_index.js');
const { layout } = require('./smb_listing_layout.js');
const { analyze, contiguousRanges, decode, sha256 } = require('./smb_static_analysis.js');

const shiftBreak = 0xaeb8;
const shift = 0x24;
const revisionSpans = [
    [0xaeb8, 0xaedb, 'revision-inserted-area-data'],
    [0xff86, 0xffef, 'revision-extra-audio-data'],
    [0xfff3, 0xfff9, 'revision-tail-data'],
];
const hex = value => value.toString(16).toUpperCase().padStart(4, '0');
const id = (index, width) => String(index).padStart(width, '0');
const signed = value => (value >= 0 ? '+' : '') + value;

function signature(instructions, start, width) {
    const values = [];
    let address = start;
    for (let index = 0; index < width; index++) {
        const entry = instructions.get(address);
        if (!entry) return null;
        values.push(entry.opcode);
        address += entry.size;
    }
    return values.join(',');
}

function reconcile(source, direct, width = 7) {
    const byAddress = new Map(source.instructions.map(([address, opcode, size]) => [address, { opcode, size }]));
    const candidates = new Map();
    for (const address of direct.instructions.keys()) {
        const key = signature(direct.instructions, address, width);
        if (key === null) continue;
        if (!candidates.has(key)) candidates.set(key, []);
        candidates.get(key).push(address);
    }
    const anchors = [];
    for (const [expected, label, line] of source.labels) {
        const key = signature(byAddress, expected, width);
        const matches = candidates.get(key);
        if (matches?.length !== 1) continue;
        const [actual] = matches;
        anchors.push([expected, actual, actual - expected, label, line]);
    }
    return anchors;
}

function reconcileRows(source, direct, rom, listing) {
    const anchors = reconcile(source, direct);
    const shifts = new Map();
    for (const [, , delta] of anchors) shifts.set(delta, (shifts.get(delta) || 0) + 1);
    const rows = [
        'format=mysmb-listing-reconcile-v1',
        'rom-sha256=' + sha256(rom), 'listing-sha256=' + sha256(listing),
        'listing-labels=' + source.labels.length, 'listing-instructions=' + source.instructions.length,
        'unique-opcode-anchors=' + anchors.length, 'distinct-address-shifts=' + shifts.size,
    ];
    for (const [delta, count] of [...shifts].sort(([a, ac], [b, bc]) => bc - ac || a - b)) {
        rows.push('shift=' + signed(delta) + ',anchors=' + count);
    }
    for (const [index, [expected, actual, delta, label, line]] of anchors.entries()) {
        rows.push('anchor-' + id(index, 4) + '=listing:' + hex(expected) + ',rom:' + hex(actual) +
            ',shift:' + signed(delta) + ',label:' + label + ',line:' + line);
    }
    return rows;
}

function mapListingAddress(address) {
    return address < shiftBreak ? address : address + shift;
}

function reconciledData(source) {
    const data = new Set();
    for (const [start, length] of source.data) {
        for (let index = 0; index < length; index++) {
            const address = mapListingAddress(start + index);
            if (address >= 0x8000 && address <= 0xffff) data.add(address);
        }
    }
    return data;
}

function romOnlyData() {
    const data = new Set();
    for (const [start, end] of revisionSpans) {
        for (let address = start; address <= end; address++) data.add(address);
    }
    return data;
}

function ledger(prg, source, direct) {
    const code = new Set(direct.code);
    const shiftedCode = new Set();
    for (const [sourceAddress, opcode, size] of source.instructions) {
        const address = mapListingAddress(sourceAddress);
        const entry = decode(prg, address);
        if (entry?.opcode !== opcode || entry.size !== size) continue;
        for (let index = 0; index < size; index++) {
            const byte = address + index;
            if (byte >= 0xfffa || code.has(byte)) continue;
            code.add(byte);
            shiftedCode.add(byte);
        }
    }
    const claimed = new Set(code);
    function addData(candidates) {
        const data = new Set();
        for (const address of candidates) {
            if (address >= 0xfffa || claimed.has(address)) continue;
            claimed.add(address);
            data.add(address);
        }
        return data;
    }
    const sameAddressData = addData(direct.data);
    const shiftedData = addData(reconciledData(source));
    const revisionData = addData(romOnlyData());
    const unresolved = new Set();
    for (let address = 0x8000; address < 0xfffa; address++) {
        if (!claimed.has(address)) unresolved.add(address);
    }
    return { shiftedCode, sameAddressData, shiftedData, revisionData, unresolved };
}

function ledgerRows(prg, source, direct, rom) {
    const result = ledger(prg, source, direct);
    const unresolved = contiguousRanges(result.unresolved);
    const rows = [
        'format=mysmb-complete-prg-ledger-v1', 'rom-sha256=' + sha256(rom), 'prg-bytes=32768',
        'direct-cfg-code-bytes=' + direct.code.size, 'reconciled-code-additions=' + result.shiftedCode.size,
        'same-address-listing-data-bytes=' + result.sameAddressData.size,
        'reconciled-shifted-data-bytes=' + result.shiftedData.size,
        'rom-only-revision-data-bytes=' + result.revisionData.size, 'vector-bytes=6',
        'unresolved-bytes=' + result.unresolved.size, 'source-shift-break=' + hex(shiftBreak),
        'source-post-break-shift=' + signed(shift), 'decoded-instructions=' + direct.instructions.size,
        'jump-engine-tables=' + direct.dispatchTables.length, 'indirect-jumps=' + direct.indirect.length,
        'listing-mismatch-sites=' + direct.listingMismatch.length, 'unresolved-ranges=' + unresolved.length,
    ];
    for (const [start, end, category] of revisionSpans) {
        rows.push('rom-only-data=cpu:' + hex(start) + '-' + hex(end) + ',bytes:' + (end - start + 1) +
            ',category:' + category);
    }
    for (const [index, [start, end]] of unresolved.entries()) {
        rows.push('unresolved-range-' + id(index, 3) + '=cpu:' + hex(start) + '-' + hex(end) + ',bytes:' + (end - start + 1));
    }
    return rows;
}

if (require.main === module) {
    try {
        const [mode, ...args] = process.argv.slice(2);
        const { values: { rom, listing, output } } = parseArgs({ args, options: {
            rom: { type: 'string' }, listing: { type: 'string' }, output: { type: 'string' },
        } });
        if (!['reconcile', 'complete'].includes(mode) || !rom || !listing || !output) {
            throw new Error('Required: <reconcile|complete> --rom <file> --listing <file> --output <file>');
        }
        const [prg] = readNrom(rom);
        const source = layout(listing);
        const direct = analyze(prg, listing);
        const rows = mode === 'reconcile' ? reconcileRows(source, direct, rom, listing) : ledgerRows(prg, source, direct, rom);
        fs.mkdirSync(path.dirname(output), { recursive: true });
        fs.writeFileSync(output, rows.join('\n') + '\n', 'ascii');
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

module.exports = { reconcile, mapListingAddress, reconciledData, romOnlyData };
