'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { readNrom, indexListing } = require('../../../../tools/smb_asm_index.js');
const { checkLiteralSpan } = require('../../../../tools/smb_enemy_data_audit.js');

const recordSize = 4409;
const ranges = (first, end) => Array.from({ length: end - first }, (_, index) => first + index);
const excluded = new Set([...ranges(0, 8), ...ranges(0x100, 0x200), 0x778, 0x779]);
const columnScope = [...ranges(0x6a1, 0x6ae), ...ranges(0x72c, 0x736)];

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function hex(value, width = 0) {
    return value.toString(16).padStart(width, '0');
}

function readFrames(file, kind, samples) {
    const data = fs.readFileSync(file);
    const magic = Buffer.from([77, 83, 70, kind === 'rom' ? 82 : 78, 2, 0, 0, 0]);
    check(data.length === 12 + samples * recordSize && data.subarray(0, 8).equals(magic) &&
        data.readUInt32LE(8) === samples, 'Invalid frame type, version or count: ' + file);
    return Array.from({ length: samples }, (_, index) => {
        const begin = 12 + index * recordSize;
        return data.subarray(begin, begin + recordSize);
    });
}

function counts(file, address, count) {
    const lines = fs.readFileSync(file, 'ascii').trim().split(/\r?\n/);
    const columns = lines.shift().split(',');
    const key = columns.indexOf(address);
    const value = columns.indexOf(count);
    check(key >= 0 && value >= 0, 'Missing recorder columns in ' + file);
    return new Map(lines.map(line => {
        const item = line.split(',');
        const id = Number.parseInt(item[key], 16);
        const hits = Number(item[value]);
        check(Number.isSafeInteger(id) && Number.isSafeInteger(hits), 'Invalid recorder row in ' + file);
        return [id, hits];
    }));
}

function route(directory, name, samples = 2) {
    const at = file => path.join(directory, file);
    const original = readFrames(at('rom-' + name + '.msfr'), 'rom', samples);
    const translated = readFrames(at('native-' + name + '.msfn'), 'native', samples);
    return { original, translated,
        pc: counts(at('pc-' + name + '.txt'), 'pc', 'hits'),
        ram: original.map(frame => frame.subarray(4, 2052)),
        otherRam: translated.map(frame => frame.subarray(4, 2052)),
    };
}

function compareRam(a, b, accept, label) {
    const offsets = [];
    for (let address = 0; address < 2048; address++) {
        if (a[address] === b[address]) continue;
        check(accept(address), label + ': RAM difference at $' + hex(address, 4));
        offsets.push(address);
    }
    return offsets;
}

function residuals(record, scope, label) {
    const owned = new Set(scope);
    const differences = new Set();
    for (const [index, ram] of record.ram.entries()) {
        compareRam(ram, record.otherRam[index], offset => !owned.has(offset), label)
            .forEach(offset => differences.add(offset));
    }
    return [...differences].sort((a, b) => a - b);
}

function requireHits(pc, entries, label) {
    for (const address of entries) check(pc.get(address) > 0, label + ': missing original entry $' + hex(address));
}

function castleColumns(directory) {
    const cases = [
        ['axe', 0x6a7, 0xc5, 255, [0x9508, 0x9a09, 0x9a0e, 0x9a20]],
        ['chain', 0x6a8, 0x0c, 255, [0x9508, 0x9a0e, 0x9a20]],
        ['bridge', 0x6a9, 0x89, 11, [0x9508, 0x9a01, 0x9a0e, 0x9a20]],
        ['empty', 0x6a5, 0xc4, 255, [0x9508, 0x9a19, 0x9a20]],
        ['bridge-mid', 0x6a9, 0x89, 4, [0x9508, 0x9a01, 0x9a0e, 0x9a20]],
        ['bridge-end', 0x6a9, 0x89, 255, [0x9508, 0x9a01, 0x9a0e, 0x9a20]],
    ];
    return Object.fromEntries(cases.map(([name, row, tile, length, entries]) => {
        const record = route(directory, name);
        requireHits(record.pc, entries, name);
        const first = record.ram[0];
        check(first[row] === tile && first[0x732] === length, name + ': vacuous route');
        check(first[0x735] === 0 && (name !== 'axe' || first[0x773] === 8), name + ': wrong column or axe control');
        return [name, { frames: 2, chainOutputMismatchCount: 0,
            romEntryHits: Object.fromEntries(entries.map(pc => [hex(pc, 4), record.pc.get(pc)])),
            otherRamDifferenceAddresses: residuals(record, [...columnScope, 0x773], name).map(offset => hex(offset, 4)),
        }];
    }));
}

function stairs(directory) {
    return ranges(0, 12).map(caseNumber => {
        const record = route(directory, caseNumber);
        const entries = [0x9508, 0x9ab7, 0x9ac1, 0x9b7d];
        if (caseNumber === 9) entries.push(0x9abc);
        requireHits(record.pc, entries, 'staircase ' + caseNumber);
        const index = caseNumber < 9 ? caseNumber : [8, 9, 255][caseNumber - 9];
        const first = record.ram[0];
        const length = caseNumber < 9 ? (caseNumber - 1) & 255 : caseNumber === 9 ? 7 : 255;
        check(first[0x734] === index && first[0x732] === length, 'Wrong staircase control: ' + caseNumber);
        if (index < 9) {
            const top = [3, 3, 4, 5, 6, 7, 8, 9, 10][index];
            check(ranges(top, 11).every(row => first[0x6a1 + row] === 0x61) && first[0x735] === 0,
                'Wrong staircase row or remaining height: ' + caseNumber);
        } else {
            const [target, height] = index === 9 ? [0x6c1, 3] : [0x75c, 6];
            check(first[target] === 0x61 && first[0x735] === height, 'Wrong adjacent-ROM step: ' + caseNumber);
        }
        return { case: caseNumber, index, chainOutputMismatches: 0,
            otherRamDifferences: residuals(record, [...columnScope, 0x6c1, 0x75c], caseNumber)
                .map(offset => '0x' + hex(offset)) };
    });
}

function pipeWitness(record, number) {
    const shape = Math.floor(number / 2);
    const side = number % 2;
    const row = [10, 9, 8, 7, 8, 2, 4, 0, 2, 4, 8, 9, 6, 10, 8, 1][shape];
    const count = Math.min(Math.max(shape % 8, 1), 12 - row);
    const expected = [...Array(11).fill(0), 0x54, 0x54];
    expected[row] = (shape >= 8 ? 0x10 : 0x12) + side;
    expected.fill(0x14 + side, row + 1, row + count + 1);
    requireHits(record.pc, [0x9508, 0x9925, 0x992f, 0x9935, 0x9936, 0x9b7d, 0x9bab], number);
    const first = record.ram[0];
    check(record.pc.get(0x9925) === (side ? 1 : 2) && first[0x732] === 255 &&
        expected.every((tile, index) => first[0x500 + index * 16] === tile), 'Wrong first pipe column: ' + number);
}

function boundaryWitness(record, number) {
    const shape = Math.floor(number / 4);
    const variant = number % 4;
    const slot = variant === 0 ? 2 : variant - 1;
    const length = [7, 0, 6, 6, 7, 6][shape];
    const retained = variant === 0 && length ? (length - 2) & 255 : variant === 3 ? 125 : 255;
    const row = [1, 2, 5, 3, 9, 6][shape];
    requireHits(record.pc, [0x9508, 0x9571, 0x9588, 0x9595, 0x959d, 0x95e2, 0x965f], number);
    check(record.pc.get(0x9595) === 6 && record.ram[0][0x500 + 16 * row] === ([0, 4].includes(shape) ? 0xc2 : 0x51),
        'Wrong parser tile or slot visit count: ' + number);
    for (const ram of record.ram) {
        check(ram[0x72c] === 1 && ram[0x72a] === 1 && ram[0x72b] === 0 &&
            ram[0x72d + slot] === 255 && ram[0x730 + slot] === retained, 'Wrong parser cursor/page/slot: ' + number);
    }
}

function parserRoutes(directory, mode) {
    const pipe = mode === 'pipe';
    const results = ranges(0, pipe ? 32 : 24).flatMap(number => {
        const record = route(directory, number);
        if (pipe) pipeWitness(record, number);
        else boundaryWitness(record, number);
        return record.ram.map((ram, sample) => ({
            case: number, sample, persistentMismatches: 0,
            residualAddresses: compareRam(ram, record.otherRam[sample], address => excluded.has(address), number)
                .map(address => '0x' + hex(address)),
        }));
    });
    fs.writeFileSync(path.join(directory, 'route-summary.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(pipe ? '32 original-ROM pipe routes pass: every first-column tile and persistent state match' :
        '24 parser wrap routes pass; exact tile/cursor/page/slot witnesses and 1782 persistent bytes per sample match');
}

function sceneRoutes(directory, args) {
    const families = new Map([
        ['castle', ['L_CastleArea', 6, 'L_GroundArea1', 5]], ['ground', ['L_GroundArea', 22, 'L_UndergroundArea1', 16]],
        ['underground', ['L_UndergroundArea', 3, 'L_WaterArea1', null]], ['water', ['L_WaterArea', 3, 'GameMode', null]],
    ]);
    const family = args.family || 'castle';
    check(families.has(family) && args.rom && args.asm, 'Scene requires --rom, --asm and a known --family');
    const [prefix, count, successor, continued] = families.get(family);
    const [prg] = readNrom(args.rom);
    const { labels, mismatch } = indexListing(args.rom, args.asm);
    check(!mismatch, 'Listing opcode mismatch before scene binding');
    const symbols = new Map(labels.map(([name, ...rest]) => [name, rest]));
    const listing = fs.readFileSync(args.asm, 'latin1').replace(/\r\n?/g, '\n').split('\n');
    const spans = ranges(1, count + 1).map(number => {
        const name = prefix + number;
        const [start, line] = symbols.get(name);
        let [end, next] = symbols.get(number === count ? successor : prefix + (number + 1));
        let data = checkLiteralSpan(prg, start, end, listing.slice(line, next - 1));
        if (family === 'water' && number === count) {
            check(data.subarray(-2).equals(Buffer.from([253, 255])), 'Wrong tail after water stream');
            data = data.subarray(0, -1);
            end--;
        }
        check(data.length % 2 === 1 && data.at(-1) === 253 &&
            data.every((byte, index) => index < 2 || index % 2 || index === data.length - 1 || byte !== 253),
        'Unexpected scene terminator: ' + name);
        return { name, start, end };
    });
    const coverage = spans.map(() => new Set());
    const routes = ranges(0, count + Number(continued !== null)).map(number => {
        const area = number < count ? number : continued;
        const { name, start, end } = spans[area];
        const samples = family === 'ground' && number === count ? 257 : 129;
        const record = route(directory, number, samples);
        const differences = new Set();
        for (const [sample, a] of record.original.entries()) {
            compareRam(record.ram[sample], record.otherRam[sample], offset => excluded.has(offset), number)
                .forEach(offset => differences.add(offset));
            check(a.subarray(2052).equals(record.translated[sample].subarray(2052)), number + ': visible output');
        }
        const first = record.ram[0];
        const last = record.ram.at(-1);
        check(first.readUInt16LE(0xe7) === start + 2 && last[0x725] === (number === count ? 32 : 16),
            number + ': scene cursor or column count');
        if (number !== continued) {
            check(last[0x72c] === end - start - 3 && prg[start - 0x8000 + 2 + last[0x72c]] === 253,
                number + ': wrong parser end cursor');
        }
        for (const [address, reads] of counts(path.join(directory, 'reads-' + number + '.csv'), 'address', 'reads')) {
            if (reads) coverage[area].add(address);
        }
        requireHits(record.pc, ['GetAreaDataAddrs', 'AreaParserTaskControl', 'ProcessAreaData', 'DecodeAreaData',
            'EndAParse'].map(name => symbols.get(name)[0]), number);
        return { case: number, node: name, samples, persistentMismatches: 0, outputMismatches: 0,
            scratchOrMirrorResiduals: [...differences].sort((a, b) => a - b).map(value => '0x' + hex(value)) };
    });
    for (const [index, { name, start, end }] of spans.entries()) {
        check(ranges(start, end).every(address => coverage[index].has(address)), name + ': unread scene bytes');
    }
    const summary = { routes, bytesBoundAndConsumed: spans.reduce((n, span) => n + span.end - span.start, 0),
        sceneNodes: spans.map(span => span.name), samples: routes.reduce((n, result) => n + result.samples, 0),
        note: 'Controlled NMI-return samples; scratch, stack and two PPU mirrors excluded from RAM comparison.' };
    fs.writeFileSync(path.join(directory, 'route-summary.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(routes.length + ' ' + family + ' routes / ' + summary.samples +
        ' samples match; all ' + summary.bytesBoundAndConsumed + ' scene bytes consumed');
}

try {
    const { values: args, positionals } = parseArgs({ allowPositionals: true, options: {
        rom: { type: 'string' }, asm: { type: 'string' }, family: { type: 'string' },
    } });
    const [mode, input] = positionals;
    check(positionals.length === 2 && ['castle-column', 'stairs', 'pipe', 'boundary', 'scene'].includes(mode),
        'Select castle-column, stairs, pipe, boundary or scene and a build directory');
    const directory = fs.realpathSync(input);
    const build = fs.realpathSync(path.resolve(__dirname, '../../../../build'));
    const relative = path.relative(build, directory);
    check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..',
        'Recorder data must remain below build');
    if (mode === 'scene') sceneRoutes(directory, args);
    else if (mode === 'castle-column') console.log(JSON.stringify(castleColumns(directory), null, 2));
    else if (mode === 'stairs') console.log(JSON.stringify(stairs(directory), null, 2));
    else parserRoutes(directory, mode);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
