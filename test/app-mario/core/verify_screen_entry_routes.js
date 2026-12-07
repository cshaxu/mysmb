'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { check, compareRam, counts, excluded, hex, ranges, readFrames, recorderDirectory, requireHits } =
    require('./area/area_route_records.js');

const palette = new Map([[0, [0, 0x22]], [4, [0, 0x0f]], [5, [9, 0x22]], [6, [10, 0x0f]], [7, [4, 0x0f]]]);
const screenFields = [0x73c, 0x744, 0x74e, 0x753, 0x756, 0x773, 0x300];
const timeFields = [0x73c, 0x759, 0x7a0, 0x774, 0x300];

function screen(mode, paths, args) {
    check(paths.length === 2, 'Expected original and native frame files');
    const first = readFrames(paths[0], 'rom', 4);
    const second = readFrames(paths[1], 'native', 4);
    const isPalette = mode === 'palette';
    const fields = isPalette ? screenFields : timeFields;
    const end = isPalette ? 0x309 : 0x329;
    const ram = frame => frame.subarray(4, 2052);
    function packet(data) { return data.subarray(0x301, end); }
    for (const [index, frame] of first.entries()) {
        const a = ram(frame);
        const b = ram(second[index]);
        check(fields.every(offset => a[offset] === b[offset]), index + ': screen task RAM differs');
        check(packet(a).equals(packet(b)), index + ': screen buffer differs');
    }
    const original = ram(first[0]);
    if (isPalette) {
        const value = Number(args['background-control']);
        check(args.route === undefined && /^\d+$/.test(args['background-control'] || '') && palette.has(value),
            'Expected --background-control 0, 4, 5, 6 or 7');
        const [control, background] = palette.get(value);
        const expected = [0x0b, value, 1, 0, 1, control, 7];
        check(fields.every((offset, index) => original[offset] === expected[index]), 'Missing task-ten palette state');
        check(packet(original).equals(Buffer.from([0x3f, 0x10, 4, background, 0x16, 0x27, 0x18, 0])),
            'Missing $3f10 packet');
    } else {
        check(args['background-control'] === undefined && ['timeup', 'no-timeup'].includes(args.route),
            'Expected --route timeup or no-timeup');
        const shown = args.route === 'timeup';
        check(original[0x73c] === (shown ? 5 : 6), 'Wrong source screen task');
        if (shown) check(original[0x759] === 0 && original[0x7a0] === 7 && original[0x774] === 0,
            'Missing Time Up output');
    }
}

function compareOutput(a, b, ignore, label) {
    compareRam(a.subarray(4, 2052), b.subarray(4, 2052), ignore, label);
    check(a.subarray(2052).equals(b.subarray(2052)), label + ': output differs');
}

function entry(directory, source) {
    const file = name => path.join(directory, name);
    const rom = fs.readFileSync(source);
    check(rom.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26])) && rom[4] === 2 && !(rom[6] & 4),
        'Invalid GameRoutines ROM');
    const targets = [0x8fe4, 0x8567, 0x9071, 0xaeea];
    check(targets.every((pc, index) => rom.readUInt16LE(16 + 0xaee2 - 0x8000 + 2 * index) === pc),
        'GameRoutines vector differs');
    const entryCases = [];
    for (const number of ranges(0, 4)) {
        const at = (kind, suffix) => file('entry-' + kind + '-' + number + suffix);
        const original = readFrames(at('rom', '.msfr'), 'rom', 1)[0];
        const pc = counts(at('pc', '.csv'), 'pc', 'hits');
        requireHits(pc, [0xaedc, 0xaeea, 0xaeed, 0xaef0, 0xaef3, 0xaef6, 0xaef9, 0xaefb, 0xb04a], number);
        check(Boolean(pc.get(0xaefd)) === (number < 2) && Boolean(pc.get(0xaefe)) === (number >= 2),
            number + ': wrong child branch');
        const widths = [32, 64].map(bits => {
            const native = readFrames(at('native' + bits, '.msfn'), 'native', 1)[0];
            compareOutput(original, native, address => excluded.has(address), number + '/' + bits);
            check(native[4 + 0x772] === (number < 2 ? 0 : 3), number + ': wrong operation task');
            entryCases.push({ case: number, bits, persistentResidual: [] });
            return native;
        });
        check(widths[0].equals(widths[1]), number + ': native width mismatch');
    }
    for (const mode of ['start', 'idle']) {
        const original = readFrames(file(mode + '-rom.msfr'), 'rom', 600);
        const pc = counts(file(mode + '-pc.csv'), 'pc', 'hits');
        if (mode === 'start') requireHits(pc, [0xaedc, ...targets], mode);
        const widths = [32, 64].map(bits => {
            const native = readFrames(file(mode + '-native' + bits + '.msfn'), 'native', 600);
            native.forEach((frame, index) => compareOutput(original[index], frame,
                address => address < 0x200 || address === 0x778 || address === 0x779, mode + '/' + bits + '/' + index));
            return native;
        });
        check(widths[0].every((frame, index) => frame.equals(widths[1][index])), mode + ': native width mismatch');
    }
    const summary = { vectorTargets: targets.map(pc => '0x' + hex(pc)), entryCases, ordinaryRoutes: 2,
        samplesPerOrdinaryRoute: 600,
        limits: 'Entry-only credit. All four dispatch fixtures and both ordinary routes are exact outside excluded scratch state; this remains a bounded entry/dispatch proof.' };
    fs.writeFileSync(file('entry-verified.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log('Game entry: four vectors, both post-child branches, both controllers and two 600-frame routes verified within reported boundaries');
}

try {
    const [mode, ...args] = process.argv.slice(2);
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
        rom: { type: 'string' }, route: { type: 'string' }, 'background-control': { type: 'string' },
    } });
    if (mode === 'entry') {
        check(positionals.length === 1 && values.rom && Object.keys(values).length === 1,
            'Expected entry <build-dir> --rom <image>');
        entry(recorderDirectory(positionals[0]), values.rom);
    } else {
        check(['palette', 'timeup'].includes(mode) && !values.rom, 'Select entry, palette or timeup');
        screen(mode, positionals, values);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
