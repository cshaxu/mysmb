'use strict';

const fs = require('node:fs');
const path = require('node:path');

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function real(data, start) {
    const exponent = data.readUInt16LE(start + 1);
    if (!exponent) return 0;
    const mantissa = data.readBigUInt64LE(start + 2) >> 8n;
    const shift = exponent - 1127;
    const scaled = shift >= -1022 ? Number(mantissa) * 2 ** shift :
        (Number(mantissa) * 2 ** (shift + 54)) * 2 ** -54;
    return data[start] ? -scaled : scaled;
}

function sameStreams(first, second, bytes) {
    const left = fs.openSync(first, 'r');
    try {
        const right = fs.openSync(second, 'r');
        try {
            check(fs.fstatSync(left).size === bytes && fs.fstatSync(right).size === bytes,
                'Incomplete continuation stream');
            const a = Buffer.alloc(65536);
            const b = Buffer.alloc(65536);
            for (let offset = 0; offset < bytes; offset += a.length) {
                const count = Math.min(a.length, bytes - offset);
                check(fs.readSync(left, a, 0, count, offset) === count &&
                    fs.readSync(right, b, 0, count, offset) === count, 'Truncated continuation stream');
                check(a.subarray(0, count).equals(b.subarray(0, count)), 'Game/pixels/integer-audio/PCM byte difference');
            }
        } finally {
            fs.closeSync(right);
        }
    } finally {
        fs.closeSync(left);
    }
}

function compare(first, second, receipt) {
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    function bounded(file) {
        const relative = path.relative(build, file);
        check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..',
            'Local outputs must remain under build');
        return file;
    }
    const output = path.resolve(receipt);
    bounded(path.join(fs.realpathSync(path.dirname(output)), path.basename(output)));
    check(!fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink(), 'Receipt must remain under build');
    const inputs = (suffix) => [first, second].map(file => bounded(fs.realpathSync(file + suffix)));
    const frames = 240;
    const bytes = frames * (4622 + 64 + 61440 + 1470);
    sameStreams(...inputs('.stream'), bytes);
    const [a, b] = inputs('.audio').map(file => fs.readFileSync(file));
    const stride = 124;
    check(a.length === frames * stride && b.length === frames * stride, 'Incomplete audio continuation');
    const maxima = Array(6).fill(0);
    const counts = Array(6).fill(0);
    for (let start = 0; start < a.length; start += stride) {
        check(a.subarray(start, start + 64).equals(b.subarray(start, start + 64)), 'Integer audio state differs');
        for (let field = 0; field < maxima.length; field++) {
            const offset = start + 64 + field * 10;
            const delta = Math.abs(real(a, offset) - real(b, offset));
            check(Number.isFinite(delta), 'Invalid numeric audio state');
            maxima[field] = Math.max(maxima[field], delta);
            counts[field] += Number(delta !== 0);
        }
    }
    check(Math.max(...maxima.slice(0, 4)) < 1e-10 && Math.max(...maxima.slice(4)) < 1e-8,
        'Numeric audio continuation exceeded the tolerance');
    const result = { frames, pcmSamples: 176400, comparedBytes: bytes,
        gamePixelIntegerAudioPcmByteDifferences: 0, maximumHostNumericDifferences: maxima,
        numericFrameCounts: counts, romCredit: 0, exhaustiveEquivalence: false };
    fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result));
}

try {
    const args = process.argv.slice(2);
    check(args.length === 3, 'Supply both continuation receipt paths and an output path');
    compare(...args);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
