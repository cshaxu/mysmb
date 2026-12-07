'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ranges, excluded, check, hex, route, compareRam, residuals, requireHits,
    recorderDirectory } = require('./area_route_records.js');

const columnScope = [...ranges(0x6a1, 0x6ae), ...ranges(0x72c, 0x736)];
const addresses = offsets => offsets.map(offset => '0x' + hex(offset));

function blockAddress(directory) {
    return ranges(0, 48).flatMap(number => {
        const record = route(directory, number);
        let base;
        if (number < 32) {
            requireHits(record.pc, [0x9508, 0x9925, 0x9be1, 0x9be7, 0x9bea, 0x9bf0, 0x9bf3, 0x9bf5], number);
            check(record.pc.get(0x9be1) === 2, number + ': expected two parser columns');
            base = 0x500 + Math.floor(number / 16) * 0xd0 + number % 16;
            const expected = [0, 0, 0, 0, 0, 0, 0, 0x13, 0x15, 0x15, 0x15, 0x54, 0x54];
            check(expected.every((tile, row) => record.ram[0][base + row * 16] === tile) &&
                record.ram[0][0x6a0] === (number + 2) % 32, number + ': wrong physical column or cursor');
        } else {
            requireHits(record.pc, [0x8ffe, 0x9012], number);
            check(record.pc.get(0x9012) === 1, number + ': expected one initialization');
            const page = (number - 32) % 8;
            const parity = page % 2;
            base = 0x500 + parity * 0xd0;
            for (const ram of record.ram) {
                check(ram[0x6a0] === parity * 16 && [0x71a, 0x725, 0x728].every(offset => ram[offset] === page) &&
                    ram[0x720] === 0x20 + parity * 4 && ram[0x721] === 0x80, number + ': wrong entrance state');
            }
        }
        return record.ram.map((ram, sample) => ({ column: number, address: '0x' + hex(base), sample,
            persistentMismatches: 0, residualAddresses: addresses(compareRam(ram, record.otherRam[sample],
                offset => excluded.has(offset), number)) }));
    });
}

function rowColumn(directory) {
    const rows = [3, 5, 1, 4];
    const entries = [0x9a2e, 0x9a3e, 0x9a50, 0x9a59];
    return ranges(0, 32).map(number => {
        const kind = Math.floor(number / 8);
        const areaType = Math.floor(number / 2) % 4;
        const cloud = number % 2;
        const record = route(directory, number);
        const required = [0x9508, entries[kind]];
        required.push(...(kind < 2 ? [0x9a44, 0x9a48] : [0x9a5f]));
        if (kind === 0) {
            required.push(0x9a38);
            if (cloud) required.push(0x9a36);
        }
        requireHits(record.pc, required, number);
        const table = kind % 2 === 0 ? [0x22, 0x51, 0x52, 0x52] : [0x69, 0x61, 0x61, 0x62];
        const tile = kind === 0 && cloud ? 0x88 : table[areaType];
        const height = [1, 1, 3, 4][kind];
        const start = 0x6a1 + rows[kind];
        check(record.ram[0].subarray(start, start + height).every(value => value === tile) &&
            record.ram[0][0x732] === [4, 1, 255, 255][kind], number + ': wrong tile, height or length');
        return { case: number, kind, areaType, cloud, chainOutputMismatches: 0,
            otherRamDifferences: addresses(residuals(record, columnScope, number)) };
    });
}

function jumpspring(directory) {
    const fields = [0x87, 0x6e, 0xcf, 0x58, 0x16, 0xb6, 0x0f];
    const scope = [...fields.flatMap(start => ranges(start, start + 6)),
        ...ranges(0x500, 0x6ae), ...ranges(0x72c, 0x736)];
    return ranges(0, 8).map(number => {
        const record = route(directory, number);
        requireHits(record.pc, [0x8567, 0x86e6, 0x9508, 0x994a, 0x9ad3, 0x9bbb, 0x9bcb, 0x9bd3], number);
        const slot = Math.min(number, 5);
        const expected = [0x70, 1, 0xb0, 0xb0, 0x32, 1, [1, 2, 0][Math.max(0, number - 5)]];
        const ram = record.ram[0];
        check(fields.every((offset, index) => ram[offset + slot] === expected[index]) &&
            ram[0x590] === 0x67 && ram[0x5a0] === 0x68, number + ': wrong slot or spring tiles');
        return { case: number, slot, chainOutputMismatches: 0,
            otherRamDifferences: addresses(residuals(record, scope, number)) };
    });
}

function cannon(directory) {
    const scope = [...ranges(0x46a, 0x47d), ...ranges(0x6a1, 0x6b1), ...ranges(0x72c, 0x736)];
    return ranges(0, 30).map(number => {
        const record = route(directory, number);
        const shape = Math.floor(number / 6);
        const slot = number % 6;
        const height = [0, 1, 2, 5, 15][shape];
        const row = [10, 9, 8, 5, 11][shape];
        const column = [12, 3, 14, 6, 1][shape];
        const entries = [0x9508, 0x9a69, 0x9a85, 0x9aa1];
        if (height >= 1) entries.push(0x9a77);
        if (height >= 2) entries.push(0x9a80, 0x9b7d);
        requireHits(record.pc, entries, number);
        const ram = record.ram[0];
        check(ram[0x46a] === (slot + 1) % 6 && ram[0x46b + slot] === 1 &&
            ram[0x471 + slot] === column * 16 && ram[0x477 + slot] === row * 16 + 32,
        number + ': wrong cannon registration');
        const last = shape === 4 ? 13 : Math.min(row + height, 12);
        check(ranges(row, last + 1).every(index => ram[0x6a1 + index] === 0x64 + Math.min(index - row, 2)) &&
            (shape !== 4 || ram[0x735] === 13), number + ': wrong cannon extent');
        return { case: number, height, slot, chainOutputMismatches: 0,
            otherRamDifferences: addresses(residuals(record, scope, number)) };
    });
}

try {
    const [mode, input, ...extra] = process.argv.slice(2);
    const read = { 'block-address': blockAddress, 'row-column': rowColumn, jumpspring, cannon };
    check(Object.hasOwn(read, mode) && input && !extra.length,
        'Usage: node verify_area_object_routes.js <block-address|row-column|jumpspring|cannon> <build-dir>');
    const directory = recorderDirectory(input);
    const result = JSON.stringify(read[mode](directory), null, 2);
    if (mode === 'block-address') {
        fs.writeFileSync(path.join(directory, 'route-summary.json'), result + '\n');
        console.log('48 original-ROM routes pass: 32 physical columns and 16 initialization/parity routes');
    } else {
        console.log(result);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
