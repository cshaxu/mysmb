'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ranges, excluded, check, hex, route, compareRam, residuals, requireHits,
    recorderDirectory } = require('./area_route_records.js');

const columnScope = [...ranges(0x6a1, 0x6ae), ...ranges(0x72c, 0x736)];
const addresses = offsets => offsets.map(offset => '0x' + hex(offset));
const bytesEqual = (ram, offsets, expected) => offsets.every((offset, index) => ram[offset] === expected[index]);

function helperWitness(ram, hits, number) {
    const entries = [0x9508, 0x9bbb, 0x9bca];
    const create = [0x9bcb, 0x9bd2, 0x9bd3, 0x9bdc];
    const whirlpool = [0x46a, 0x46b, 0x471, 0x477];
    function expect(ok, meaning) { check(ok, number + ': ' + meaning); }

    if (number < 4) {
        entries.push(0x9bac, 0x9baf, 0x9bba);
        expect((hits.get(0x9bb5) || 0) === Number(number % 2 === 0), 'initialization gate');
        expect(hits.get(0x9bba) === 2, 'both length columns');
        if (number === 0) {
            entries.push(...create.slice(0, 2));
            expect(bytesEqual(ram, whirlpool, [1, 0, 0xf0, 0x30]), 'initial whirlpool');
        } else {
            expect(ram[0x46a] === 0 && ram.subarray(0x46b, 0x47d).every(value => value === 0xa5),
                'unchanged whirlpool');
        }
    } else if (number < 8) {
        entries.push(...create);
        const expected = [[0xc0, 0xc0], [0x30, 0xb0], [0xe0, 0xa0], [0x60, 0x70]][number - 4];
        expect(bytesEqual(ram, whirlpool, [1, 1, ...expected]), 'whirlpool position');
    } else if (number < 16) {
        entries.push(...create);
        const slot = Math.min(number - 8, 5);
        const fields = [0x16, 0x58, 0x6e, 0x87, 0xcf, 0xb6].map(offset => offset + slot);
        expect(bytesEqual(ram, fields, [0x32, 0xb0, 1, 0x70, 0xb0, 1]), 'enemy slot');
        expect(bytesEqual(ram, [0x590, 0x5a0], [0x67, 0x68]), 'enemy tiles');
    } else {
        entries.push(0x9baf, 0x9bba);
        expect((hits.get(0x9bb5) || 0) === Number([16, 19].includes(number)), 'fixed length gate');
        if (number < 18) {
            entries.push(...create);
            expect(bytesEqual(ram, [0xf, 0x16, 0x58, 0x6e, 0x87, 0xcf, 0x417, 0x434],
                [1, 13, 1, 1, 0x68, 0xa0, 0x88, 0xa0]), 'pipe enemy');
        } else {
            expect(ram[0x16] === 0x32 && (hits.get(0x9bd3) || 0) === 0, 'no creation');
        }
        const tiles = number === 18 ? [0x13, 0x15, 0x15] : [0x12, 0x14, 0x14];
        expect(bytesEqual(ram, [0x580, 0x590, 0x5a0], tiles), 'pipe tiles');
    }
    requireHits(hits, entries, number);
}

function helperRoutes(directory) {
    return ranges(0, 20).map(number => {
        const record = route(directory, number);
        helperWitness(record.ram[0], record.pc, number);
        return { case: number, scopedMismatches: 0, residualAddresses: record.ram.map((ram, sample) =>
            addresses(compareRam(ram, record.otherRam[sample], offset => excluded.has(offset), number))) };
    });
}

function holeRoutes(directory) {
    const scope = [...ranges(0x46a, 0x47d), ...columnScope];
    return ranges(0, 98).map(number => {
        const record = route(directory, number);
        const ram = record.ram[0];
        const entries = [0x9508, 0x9b7d, 0x9b9d, 0x9ba0, 0x9bab];
        if (number < 96) {
            const areaType = Math.floor(number / 24);
            const slot = Math.floor(number / 4) % 6;
            const initialWater = areaType === 0 && Math.floor(number / 2) % 2 === 0;
            entries.push(0x9b41, 0x9b73);
            if (initialWater) entries.push(0x9b70);
            let expectedOffset = slot;
            if (initialWater) expectedOffset = slot < 4 ? slot + 1 : 0;
            check(ram[0x46a] === expectedOffset, number + ': wrong hole offset');
            const shape = number % 2 ? [1, 0xb0, 0x50] : [0, 0xf0, 0x30];
            for (const index of ranges(0, 6)) {
                check(bytesEqual(ram, [0x46b + index, 0x471 + index, 0x477 + index],
                    initialWater && index === slot ? shape : [0xa5, 0xa5, 0xa5]), number + ': wrong registration');
            }
            check(ram[0x735] === 11 && ram.subarray(0x6a9, 0x6ae).every(tile =>
                tile === (areaType === 0 ? 0x87 : 0)), number + ': wrong hole extent');
        } else if (number === 96) {
            entries.push(0x9ac1);
            check(ram[0x6a8] === 0x61 && ram[0x6a9] !== 0x61 && ram[0x735] === 0x90, 'Wrong signed exit');
        } else {
            check(bytesEqual(ram, [0x6a8, 0x6ac, 0x6ad, 0x735], [0x50, 0x54, 0x54, 10]),
                'Wrong mushroom stem, rock or height');
        }
        requireHits(record.pc, entries, number);
        return { case: number, chainOutputMismatches: 0, otherRamDifferences: addresses(residuals(record, scope, number)) };
    });
}

function itemRoutes(directory) {
    const tiles = [0xc1, 0xc0, 0x5f, 0x60, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x5b, 0x5c, 0x5d, 0x5e];
    const rows = [1, 7, 7, 3, 3, 3, 3, 7, 3];
    const entries = [0x9b0e, 0x9b0e, 0x9b0e, 0x9b01, 0x9b19, 0x9b19, 0x9b19, 0x9b14, 0x9b19];
    const scope = [...columnScope, 0x6bc, 0x75d];
    return ranges(0, 72).map(number => {
        const selector = Math.floor(number / 8);
        const areaType = Math.floor(number / 2) % 4;
        const hidden = number % 2;
        const enabled = selector !== 3 || hidden !== 0;
        const record = route(directory, number);
        const required = [0x9508, 0x9b3c, entries[selector]];
        if (enabled) {
            required.push(0x9b36, 0x9b2c, 0x9a48, 0x9b7d);
            if (selector >= 3) required.push(0x9b19, 0x9b28);
        }
        requireHits(record.pc, required, number);
        const index = selector + (selector >= 3 && areaType !== 1 ? 5 : 0);
        check(bytesEqual(record.ram[0], [0x6a1 + rows[selector], 0x75d, 0x6bc],
            [enabled ? tiles[index] : 0, selector === 3 ? 0 : hidden, selector === 7 ? 0 : 0xa5]),
        number + ': wrong metatile, hidden flag or coin timer');
        return { case: number, selector, areaType, hidden, chainOutputMismatches: 0,
            otherRamDifferences: addresses(residuals(record, scope, number)) };
    });
}

function groupIndex(number, sizes) {
    let group = 0;
    while (number >= sizes[group]) number -= sizes[group++];
    return [group, number];
}

function persistentSamples(record, number) {
    return record.ram.map((ram, sample) => ({ case: number, sample, persistentMismatches: 0,
        residualAddresses: addresses(compareRam(ram, record.otherRam[sample], offset => excluded.has(offset), number)) }));
}

function pointerSelection(prg, record, accessed, number) {
    if (number >= 36) {
        const [kind, low] = groupIndex(number - 36, [3, 22, 3, 6]);
        return kind * 32 + low + (number % 2) * 128;
    }
    const [world, area] = groupIndex(number, [5, 5, 4, 5, 4, 4, 5, 4]);
    const index = (prg[0x1cb4 + world] + area) & 255;
    requireHits(record.pc, [0x9c03, 0x9c09, 0x9c13, 0x9c16, 0x9c1a, 0x9c1e], number);
    accessed.add(0x1cb4 + world);
    accessed.add(0x1cbc + index);
    check(bytesEqual(record.ram[0], [0x74f, 0xe7, 0xe8, 0xe9, 0xea], [0xee, 0x91, 0x92, 0x93, 0x94]),
        number + ': extra LoadAreaPointer writes');
    return prg[0x1cbc + index];
}

function pointerHeader(prg, record, accessed, pointer, number) {
    const kind = (pointer >> 5) & 3;
    const low = pointer & 31;
    const enemyIndex = (prg[0x1ce0 + kind] + low) & 255;
    const areaIndex = (prg[0x1d28 + kind] + low) & 255;
    const enemy = prg[0x1ce4 + enemyIndex] | prg[0x1d06 + enemyIndex] << 8;
    const area = prg[0x1d2c + areaIndex] | prg[0x1d4e + areaIndex] << 8;
    for (const offset of [0x1ce0 + kind, 0x1d28 + kind, 0x1ce4 + enemyIndex,
        0x1d06 + enemyIndex, 0x1d2c + areaIndex, 0x1d4e + areaIndex]) accessed.add(offset);
    const first = prg[area - 0x8000];
    const second = prg[area - 0x8000 + 1];
    check(first !== undefined && second !== undefined, number + ': invalid area header pointer');
    const color = first & 7;
    const scenery = second >> 6;
    const halfway = number >= 36 && number % 4 !== 0;
    const fields = [0x750, 0x74e, 0x74f, 0xe9, 0xea, 0xe7, 0xe8, 0x741, 0x744,
        0x710, 0x715, 0x727, 0x742, 0x743, 0x733];
    const expected = [pointer, kind, low, enemy & 255, enemy >> 8, (area + 2) & 255, (area + 2) >> 8,
        color < 4 ? color : 0, color >= 4 ? color : 0, halfway ? 2 : (first >> 3) & 7,
        first >> 6, second & 15, (second >> 4) & 3, scenery === 3 ? 3 : 0, scenery === 3 ? 0 : scenery];
    requireHits(record.pc, [0x9c22, 0x9c31, 0x9c39, 0x9c3e, 0x9c46, 0x9c4e, 0x9c53, 0x9c68, 0x9ca3, 0x9cb3], number);
    check(bytesEqual(record.ram[number < 36 ? 1 : 0], fields, expected), number + ': wrong pointer or decoded header');
}

function pointerRoutes(directory, rom) {
    const image = fs.readFileSync(rom);
    check(image.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26])) && image[4] === 2,
        'Expected an iNES image with two PRG banks');
    const offset = image[6] & 4 ? 528 : 16;
    const prg = image.subarray(offset, offset + 32768);
    check(prg.length === 32768, 'Truncated PRG data');
    const accessed = new Set();
    const results = ranges(0, 70).flatMap(number => {
        const record = route(directory, number);
        const pointer = pointerSelection(prg, record, accessed, number);
        pointerHeader(prg, record, accessed, pointer, number);
        return persistentSamples(record, number).map(sample =>
            ({ case: number, sample: sample.sample, pointer, persistentMismatches: 0,
                residualAddresses: sample.residualAddresses }));
    });
    check(ranges(0x1cb4, 0x1d70).every(offset => accessed.has(offset)), 'Unconsumed pointer table bytes');
    const last = route(directory, 70, 1);
    requireHits(last.pc, [0x9248, 0x9251, 0x9263], 'no-swap exit');
    check(bytesEqual(last.ram[0], [0xfc, 0x770, 0x772, 0x7a0, 0x7fd], [128, 0, 0, 0, 5]),
        'Wrong no-swap exit state');
    return results.concat(persistentSamples(last, 70));
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    const read = { helper: helperRoutes, hole: holeRoutes, item: itemRoutes, pointer: pointerRoutes };
    check(Object.hasOwn(read, mode) && input && !extra.length && (mode === 'pointer' ? rom : !rom),
        'Usage: node verify_area_detail_routes.js <helper|hole|item|pointer> <build-dir> [pointer-rom]');
    const directory = recorderDirectory(input);
    const result = JSON.stringify(read[mode](directory, rom), null, 2);
    if (mode === 'helper' || mode === 'pointer') {
        fs.writeFileSync(path.join(directory, 'route-summary.json'), result + '\n');
        console.log(mode === 'helper' ?
            '20 original-ROM helper routes: zero persistent mismatches; scratch/stack/PPU residuals recorded' :
            '70 pointer/header routes and no-swap TerminateGame match; all 188 table bytes consumed');
    } else {
        console.log(result);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
