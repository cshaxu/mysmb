'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function hash(bytes) {
    return createHash('sha256').update(bytes).digest('hex');
}

function readMap(file) {
    const content = fs.readFileSync(file, 'utf8');
    const segments = [];
    for (const [, first, last, size, , kind] of content.matchAll(
        /^[ \t]*([0-9A-F]+)H[ \t]+([0-9A-F]+)H[ \t]+([0-9A-F]+)H[ \t]+(\S+)[ \t]+(\S+)/gm)) {
        const [start, stop, length] = [first, last, size].map(text => parseInt(text, 16));
        check(length <= 65536, 'Segment exceeds 16-bit offset range');
        check(stop === start + Math.max(length - 1, 0), 'Inconsistent segment bounds');
        segments.push({ start, stop, length, kind });
    }
    check(segments.length, 'Missing segment records');
    const group = /^[ \t]*([0-9A-F]+):([0-9A-F]+)[ \t]+DGROUP[ \t]*\r?$/m.exec(content);
    check(group, 'Missing DGROUP');
    const base = parseInt(group[1], 16) * 16 + parseInt(group[2], 16);
    const stacks = segments.filter(segment => segment.kind === 'STACK');
    check(stacks.length === 1, 'Expected exactly one stack segment');
    const [stack] = stacks;
    check(stack.start >= base && stack.length > 0, 'Invalid stack bounds');
    const groupBytes = stack.stop + 1 - base;
    check(groupBytes <= 65536, 'DGROUP exceeds 16-bit offset range');
    return { segments, base, stack, groupBytes };
}

function measure(directory, limitLoader, reserve) {
    const programPath = path.join(directory, 'mysmb-dos16.exe');
    const program = fs.readFileSync(programPath);
    check(program.length >= 28, 'Truncated MZ header');
    check(program[0] === 0x4d && program[1] === 0x5a, 'Expected an MZ program');
    const last = program.readUInt16LE(2);
    const pages = program.readUInt16LE(4);
    check(pages > 0 && last < 512, 'Invalid MZ page counts');
    check((pages - 1) * 512 + (last || 512) === program.length, 'MZ length mismatch');
    const headerBytes = program.readUInt16LE(8) * 16;
    const minimum = program.readUInt16LE(10);
    const previousMaximum = program.readUInt16LE(12);
    check(headerBytes >= 28 && headerBytes <= program.length, 'Invalid header extent');
    check(previousMaximum >= minimum, 'Maximum allocation below minimum');
    const imageParagraphs = Math.ceil((program.length - headerBytes) / 16);
    const loadedMinimum = (imageParagraphs + minimum) * 16;
    const { segments, base, stack, groupBytes } = readMap(path.join(directory, 'mysmb-dos16.map'));
    const loadedEnd = Math.max(...segments.map(segment => segment.stop + (segment.length > 0 ? 1 : 0)));
    check(loadedMinimum >= loadedEnd, 'Minimum allocation cannot hold map');

    // Keep initialized data and stack in the MZ minimum. The startup derives
    // the optional near heap from the actual PSP allocation, capped at 64 KiB.
    const loaderBound = Math.ceil((base + 65536) / 16) - imageParagraphs;
    check(minimum <= loaderBound && loaderBound <= 65535, 'Invalid full-DGROUP allocation bound');
    const requested = reserve === null ? loaderBound : Math.min(loaderBound, minimum + reserve / 16);
    let maximum = previousMaximum;
    if (limitLoader) {
        check(previousMaximum >= requested, 'Existing maximum below requested allocation');
        if (previousMaximum !== requested) {
            // Preserve the checksum field and every loaded image byte.
            program.writeUInt16LE(requested, 12);
            fs.writeFileSync(programPath, program);
        }
        maximum = requested;
    }
    return {
        productBytes: program.length,
        productSha256: hash(program),
        segmentsChecked: segments.length,
        maximumSegmentBytes: Math.max(...segments.map(segment => segment.length)),
        dgroupBytesIncludingStack: groupBytes,
        dgroupHeadroomBytes: 65536 - groupBytes,
        stackBytes: stack.length,
        minimumLoadedBytes: loadedMinimum,
        dosPageRoundedMinimumLoadedBytes: pages * 512 - headerBytes + minimum * 16,
        maximumExtraParagraphs: maximum,
        previousMaximumExtraParagraphs: previousMaximum,
        fullDgroupLoaderBoundParagraphs: loaderBound,
        loaderBoundSatisfied: minimum <= maximum && maximum <= loaderBound,
        initialNearHeapReserveBytes: (maximum - minimum) * 16,
        loaderLimitRequested: limitLoader,
        maximumLoadedBytes: (imageParagraphs + maximum) * 16,
        dosPageRoundedMaximumLoadedBytes: pages * 512 - headerBytes + maximum * 16,
        loadedImageSha256: hash(program.subarray(headerBytes)),
        dynamicHeapIncluded: false,
        stackHighWaterMeasured: false,
        hardwarePerformanceQualified: false,
        romEquivalenceCredit: 0,
    };
}

try {
    const [destination, ...options] = process.argv.slice(2);
    check(destination, 'Supply the DOS build directory.');
    const directory = fs.realpathSync(destination);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    const relative = path.relative(build, directory);
    check(!path.isAbsolute(relative) && !relative.split(path.sep).includes('..'), 'DOS inputs must be below build');
    let limit = false;
    let reserve = null;
    for (const option of options) {
        if (option === '--limit-loader-allocation') {
            limit = true;
        } else {
            const match = /^--near-heap-reserve=([+-]?\d+)$/.exec(option);
            check(match, 'Unknown option: ' + option);
            reserve = Number(match[1]);
        }
    }
    check(reserve === null || (reserve >= 0 && reserve <= 65536 && reserve % 16 === 0),
        'Reserve must be paragraph-aligned and between 0 and 65536');
    const receipt = measure(directory, limit, reserve);
    fs.writeFileSync(path.join(directory, 'memory-receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
    console.log(JSON.stringify(receipt));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
