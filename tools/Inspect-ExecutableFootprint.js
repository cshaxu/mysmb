'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual, parseArgs } = require('node:util');

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function hash(data) {
    return createHash('sha256').update(data).digest('hex');
}

function inspectPe(data, pe) {
    const optionalStart = pe + 24;
    const count = data.readUInt16LE(pe + 6);
    const optionalSize = data.readUInt16LE(pe + 20);
    const table = optionalStart + optionalSize;
    const magic = data.readUInt16LE(optionalStart);
    check(magic === 0x10b || magic === 0x20b, 'Unexpected PE optional header');
    const wide = magic === 0x20b;
    const directory = optionalStart + (wide ? 112 : 96);
    check(directory + 128 <= table && table + count * 40 <= data.length, 'Truncated PE headers');
    const optional = Buffer.from(data.subarray(optionalStart, table));
    optional.fill(0, 64, 68);
    const headerBytes = data.readUInt32LE(optionalStart + 60);
    const sections = [];
    let end = headerBytes;
    for (let index = 0; index < count; index++) {
        const entry = table + index * 40;
        const rawBytes = data.readUInt32LE(entry + 16);
        const start = data.readUInt32LE(entry + 20);
        check(start + rawBytes <= data.length, 'Truncated PE raw section');
        end = Math.max(end, start + rawBytes);
        sections.push({
            name: data.toString('ascii', entry, entry + 8).split('\0')[0],
            virtualBytes: data.readUInt32LE(entry + 8),
            rva: data.readUInt32LE(entry + 12),
            rawBytes,
            characteristics: data.readUInt32LE(entry + 36),
            rawSha256: hash(data.subarray(start, start + rawBytes)),
        });
    }
    function boundedWide(offset) {
        const value = wide ? Number(data.readBigUInt64LE(optionalStart + offset)) : data.readUInt32LE(optionalStart + offset);
        check(Number.isSafeInteger(value), 'PE numeric field exceeds exact JSON integer range');
        return value;
    }
    return {
        format: 'PE', machine: data.readUInt16LE(pe + 4), entryRva: data.readUInt32LE(optionalStart + 16),
        imageBase: boundedWide(wide ? 24 : 28), imageBytes: data.readUInt32LE(optionalStart + 56), headerBytes,
        optionalHeaderSha256: hash(optional), loaderCharacteristics: data.readUInt16LE(pe + 22) & ~0x000c,
        symbolCount: data.readUInt32LE(pe + 16), symbolOffset: data.readUInt32LE(pe + 12),
        tailBytes: data.length - end, sections, stackReserve: boundedWide(72),
        loaderDirectories: data.toString('hex', directory, directory + 128),
    };
}

function inspectMz(data, map) {
    const u16 = at => data.readUInt16LE(at);
    const header = u16(8) * 16;
    const pages = u16(4);
    const last = u16(2);
    const declared = pages * 512 - (last ? 512 - last : 0);
    const fields = {
        format: 'DOS-MZ', headerBytes: header, declaredFileBytes: declared,
        imageFileBytes: declared - header, tailBytes: data.length - declared,
        minimumExtraParagraphs: u16(10), maximumExtraParagraphs: u16(12),
        minimumLoaderBytes: (Math.ceil((declared - header) / 16) + u16(10)) * 16,
        entryCs: u16(22), entryIp: u16(20), stackSs: u16(14), stackSp: u16(16), relocationCount: u16(6),
    };
    if (map) {
        const totals = new Map();
        let extent = 0;
        for (const line of fs.readFileSync(map, 'utf8').split(/\r?\n/)) {
            const match = /^\s*([0-9A-F]+)H\s+[0-9A-F]+H\s+([0-9A-F]+)H\s+\S+\s+(\S+)/.exec(line);
            if (!match) continue;
            const [, start, size, kind] = match;
            const length = parseInt(size, 16);
            totals.set(kind, (totals.get(kind) || 0) + length);
            extent = Math.max(extent, parseInt(start, 16) + length);
        }
        fields.mapClassBytes = Object.fromEntries(totals);
        fields.mapSegmentExtentBytes = extent;
    }
    return fields;
}

function inspect(file, cluster, map) {
    const data = fs.readFileSync(file);
    check(data.length >= 28 && data.toString('ascii', 0, 2) === 'MZ', 'Not an MZ image');
    const pe = data.length >= 64 ? data.readUInt32LE(60) : data.length;
    const result = data.length - pe > 24 && data.toString('latin1', pe, pe + 4) === 'PE\0\0'
        ? inspectPe(data, pe) : inspectMz(data, map);
    return { fileBytes: data.length, clusterBytes: cluster,
        allocatedBytes: Math.ceil(data.length / cluster) * cluster, sha256: hash(data), ...result };
}

try {
    const { values: args } = parseArgs({ options: { input: { type: 'string' }, compare: { type: 'string' },
        map: { type: 'string' }, cluster: { type: 'string', default: '512' }, output: { type: 'string' } } });
    const cluster = Number(args.cluster);
    check(args.input && args.output, 'Supply --input and --output');
    check(/^\d+$/.test(args.cluster) && Number.isSafeInteger(cluster) && cluster > 0, 'Cluster must be positive');
    const output = path.resolve(args.output);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    const below = file => {
        const relative = path.relative(build, file);
        return relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..';
    };
    let parent = path.dirname(output);
    while (!fs.existsSync(parent)) parent = path.dirname(parent);
    check(below(output) && (fs.realpathSync(parent) === build || below(fs.realpathSync(parent))) &&
        !fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink(), 'Evidence must remain beneath build');
    const record = inspect(args.input, cluster, args.map);
    if (args.compare) {
        const before = inspect(args.compare, cluster, args.map);
        check(record.format === 'PE' && before.format === 'PE', 'Loader-section comparison requires PE images');
        const keys = ['machine', 'entryRva', 'imageBase', 'imageBytes', 'headerBytes', 'sections', 'stackReserve',
            'loaderDirectories', 'optionalHeaderSha256', 'loaderCharacteristics'];
        const differences = keys.filter(key => !isDeepStrictEqual(record[key], before[key]));
        check(!differences.length, 'Loader differences: ' + differences.join(','));
        Object.assign(record, { loaderDifferences: differences, beforeFileBytes: before.fileBytes,
            savedBytes: before.fileBytes - record.fileBytes });
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const report = JSON.stringify(record, null, 2);
    fs.writeFileSync(output, report + '\n');
    console.log(report);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
