'use strict';

const fs = require('node:fs');
const path = require('node:path');
const recordSize = 4409;
const ranges = (first, end) => Array.from({ length: end - first }, (_, index) => first + index);
const excluded = new Set([...ranges(0, 8), ...ranges(0x100, 0x200), 0x778, 0x779]);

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

function recorderDirectory(input) {
    const directory = fs.realpathSync(input);
    const build = fs.realpathSync(path.resolve(__dirname, '../../../../build'));
    const relative = path.relative(build, directory);
    check(relative && !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..',
        'Recorder data must remain below build');
    return directory;
}

module.exports = { ranges, excluded, check, hex, counts, readFrames, route, compareRam, residuals, requireHits, recorderDirectory };
