'use strict';

const fs = require('node:fs');
const { parseArgs } = require('node:util');

const headerSize = 12;
const recordSize = 4409;
const fields = [
    ['cpu-ram', 4, 2048],
    ['cpu-zero-page', 4, 256],
    ['cpu-stack', 260, 256],
    ['cpu-oam-ram', 516, 256],
    ['cpu-work-0300-07ff', 772, 1280],
    ['ciram-page-0', 2052, 1024],
    ['ciram-page-1', 3076, 1024],
    ['palette', 4100, 32],
    ['oam', 4132, 256],
    ['audio-command-state', 4388, 14],
    ['ppu-control', 4402, 1],
    ['ppu-mask', 4403, 1],
    ['ppu-name-table', 4404, 1],
    ['ppu-scroll-x', 4405, 1],
    ['ppu-scroll-y', 4406, 1],
    ['ppu-address-low', 4407, 1],
    ['ppu-address-high', 4408, 1],
];

function readTrace(file, kind) {
    const bytes = fs.readFileSync(file);
    if (bytes.length < headerSize) throw new Error('Trace is shorter than its header.');
    const magic = Buffer.from([77, 83, 70, kind, 2, 0, 0, 0]);
    if (!bytes.subarray(0, 8).equals(magic)) throw new Error('Trace kind or version is unsupported.');
    const count = bytes.readUInt32LE(8);
    if (count > 600) throw new Error('Trace exceeds the 600-sample containment limit.');
    if (bytes.length !== headerSize + count * recordSize) {
        throw new Error('Trace length does not match its declared record count.');
    }
    return { bytes, count };
}

function compareRange(reference, native, referenceOffset, nativeOffset, size, sample, result, offsetCounts) {
    let different = 0;
    for (let index = 0; index < size; index++) {
        if (reference[referenceOffset + index] === native[nativeOffset + index]) continue;
        different++;
        if (result.FirstOffset < 0) result.FirstOffset = index;
        if (offsetCounts) offsetCounts[index]++;
    }
    if (different) {
        result.DifferentBytes += different;
        result.DifferentSamples++;
        if (result.FirstSample < 0) result.FirstSample = sample;
    }
}

function parseInteger(value, name) {
    const number = Number(value);
    if (!/^[+-]?\d+$/.test(value) || !Number.isSafeInteger(number) ||
        number < -2147483648 || number > 2147483647) {
        throw new Error(name + ' must be a 32-bit signed integer.');
    }
    return number;
}

function compare(reference, native, startSample, endSample, nativeOffset, topRamOffsets) {
    if (reference.count !== native.count) throw new Error('Trace sample counts differ.');
    if (endSample < 0) endSample = reference.count - 1;
    if (startSample < 0 || endSample < startSample || endSample >= reference.count ||
        startSample + nativeOffset < 0 || endSample + nativeOffset >= native.count) {
        throw new Error('Sample range is outside the trace after applying the native offset.');
    }
    const counters = fields.map(([Field]) => ({
        Field, DifferentSamples: 0, DifferentBytes: 0, FirstSample: -1, FirstOffset: -1,
    }));
    const ramOffsets = new Uint16Array(2048);
    for (let sample = startSample; sample <= endSample; sample++) {
        const referenceRecord = headerSize + sample * recordSize;
        const nativeRecord = headerSize + (sample + nativeOffset) * recordSize;
        // Ordinals are timing labels. Under vertical mirroring the CIRAM
        // pages compare directly to the two canonical native nametables.
        for (let index = 0; index < fields.length; index++) {
            const [, offset, size] = fields[index];
            compareRange(reference.bytes, native.bytes, referenceRecord + offset, nativeRecord + offset,
                size, sample, counters[index], index === 0 ? ramOffsets : null);
        }
    }
    const ranked = [...ramOffsets].map((count, offset) => ({ count, offset }))
        .filter(item => item.count)
        .sort((a, b) => b.count - a.count || a.offset - b.offset)
        .slice(0, topRamOffsets);
    return {
        Samples: reference.count,
        StartSample: startSample,
        EndSample: endSample,
        NativeSampleOffset: nativeOffset,
        Mirroring: 'vertical',
        TopRamDifferences: ranked.map(item => ({
            Address: '0x' + item.offset.toString(16).padStart(4, '0'),
            DifferentSamples: item.count,
        })),
        Results: counters,
    };
}

function main() {
    const { values: args } = parseArgs({
        options: {
            'reference-trace': { type: 'string' },
            'native-trace': { type: 'string' },
            mirroring: { type: 'string', default: 'vertical' },
            'start-sample': { type: 'string', default: '0' },
            'end-sample': { type: 'string', default: '-1' },
            'native-sample-offset': { type: 'string', default: '0' },
            'top-ram-offsets': { type: 'string', default: '16' },
        },
    });
    if (!args['reference-trace'] || !args['native-trace']) {
        throw new Error('Supply --reference-trace and --native-trace.');
    }
    if (args.mirroring.toLowerCase() !== 'vertical') throw new Error('Only vertical mirroring is supported.');
    const start = parseInteger(args['start-sample'], '--start-sample');
    const end = parseInteger(args['end-sample'], '--end-sample');
    const offset = parseInteger(args['native-sample-offset'], '--native-sample-offset');
    const top = parseInteger(args['top-ram-offsets'], '--top-ram-offsets');
    if (top < 1 || top > 64) throw new Error('--top-ram-offsets must be in the range 1 through 64.');
    const reference = readTrace(args['reference-trace'], 82);
    const native = readTrace(args['native-trace'], 78);
    const report = compare(reference, native, start, end, offset, top);
    report.Mirroring = args.mirroring;
    console.log(JSON.stringify(report, null, 2));
}

try {
    main();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
