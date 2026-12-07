'use strict';

const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

function inspectLine(line, segment, candidates) {
    const match = /^\s*([0-9a-f]+):\s+((?:[0-9a-f]{2}\s+)+)\s*(.*)/.exec(line);
    if (!match || !match[3]) return;
    const bytes = Buffer.from(match[2].replace(/\s/g, ''), 'hex');
    const prefixes = [0x26, 0x2e, 0x36, 0x3e, 0xf0, 0xf2, 0xf3];
    const opcode = bytes.find(byte => !prefixes.includes(byte));
    if (opcode === undefined) return;
    const later = [0x0f, 0x60, 0x61, 0x62, 0x63, 0x64, 0x65, 0x66, 0x67,
        0x68, 0x69, 0x6a, 0x6b, 0x6c, 0x6d, 0x6e, 0x6f, 0xc0, 0xc1, 0xc8, 0xc9, 0xf1];
    if (later.includes(opcode) || (opcode >= 0xd8 && opcode <= 0xdf) || match[3].includes('(bad)')) {
        candidates.push({ segment, fileOffset: parseInt(match[1], 16), instruction: match[3] });
    }
}

function codeSegments(data, binary, neMode) {
    const segments = [];
    if (neMode) {
        const ne = data.readUInt32LE(60);
        if (data.toString('ascii', ne, ne + 2) !== 'NE') throw new Error('Missing NE header');
        const count = data.readUInt16LE(ne + 0x1c);
        const table = ne + data.readUInt16LE(ne + 0x22);
        const shift = data.readUInt16LE(ne + 0x32);
        for (let index = 0; index < count; index++) {
            const entry = table + index * 8;
            const sector = data.readUInt16LE(entry);
            const length = data.readUInt16LE(entry + 2) || 65536;
            const flags = data.readUInt16LE(entry + 4);
            if (!sector || (flags & 1)) continue;
            const start = sector * 2 ** shift;
            if (start + length > data.length) throw new Error('Truncated NE code segment');
            segments.push({ start, length, name: 'NE' + (index + 1) });
        }
    } else {
        const map = fs.readFileSync(path.join(path.dirname(binary), 'mysmb-dos16.map'), 'utf8');
        for (const [, start, size, name] of map.matchAll(
            /^\s*([0-9A-F]+)H\s+[0-9A-F]+H\s+([0-9A-F]+)H\s+(\S+)\s+CODE\s*$/gm)) {
            const length = parseInt(size, 16);
            if (length) segments.push({ start: parseInt(start, 16), length, name });
        }
    }
    if (!segments.length) throw new Error('No executable CODE segments');
    return segments;
}

function findSwitchTables(data, begin, end, base, name, tables) {
    const patterns = [
        /\x3d(..)\x76\x03\xe9..\xd1\xe0\x8b\xd8\x2e\xff\xa7(..)/gs,
        /\x3d(..)\x76\x03\xe9..\x03\xc0\x93\x2e\xff\xa7(..)/gs,
    ];
    const code = data.toString('latin1', begin, end);
    const spans = [];
    for (const [kind, pattern] of patterns.entries()) {
        for (const match of code.matchAll(pattern)) {
            const maximum = Buffer.from(match[1], 'latin1').readUInt16LE();
            const offset = Buffer.from(match[2], 'latin1').readUInt16LE();
            const first = base + offset;
            const last = first + (maximum + 1) * 2;
            if (maximum > 511 || first < begin || last > end) continue;
            if (kind === 0 && first !== begin + match.index + match[0].length) continue;
            if (kind === 1) {
                // The CRT uses a short jump and one alignment NOP before the table.
                if (first - 3 < begin || data[first - 3] !== 0xeb || data[first - 1] !== 0x90) continue;
                const target = first - 1 + data.readInt8(first - 2);
                if (target < begin || target >= end || (target >= first && target < last)) continue;
            }
            let valid = true;
            for (let slot = first; slot < last; slot += 2) {
                const target = base + data.readUInt16LE(slot);
                if (target < begin || target >= end || (target >= first && target < last)) {
                    valid = false;
                    break;
                }
            }
            if (!valid) continue;
            spans.push([first, last]);
            tables.push({ segment: name, first, end: last, entries: maximum + 1 });
        }
    }
    return spans;
}

function audit(binary, neMode) {
    const data = fs.readFileSync(binary);
    const segments = codeSegments(data, binary, neMode);
    const header = neMode ? 0 : data.readUInt16LE(8) * 16;
    const candidates = [];
    const provenSwitchTables = [];
    const provenRuntimeData = [];
    let decodedInstructions = 0;
    const map = binary.replace(/\.[^.\\/]+$/, '.map');
    const runtimeWords = neMode && fs.existsSync(map) ? [...fs.readFileSync(map, 'utf8')
        .matchAll(/^\s*([0-9A-F]+):([0-9A-F]+)\s+__wflags\s*$/gm)] : [];
    function scan(first, last, name) {
        const output = execFileSync('objdump', ['-D', '-b', 'binary', '-m', 'i386', '-M', 'addr16,data16',
            '--insn-width=16', '--start-address=' + first, '--stop-address=' + last, binary],
        { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
        for (const line of output.split(/\r?\n/)) {
            inspectLine(line, name, candidates);
            if (/^\s*[0-9a-f]+:\s+/.test(line)) decodedInstructions++;
        }
    }
    for (const { start, length, name } of segments) {
        const begin = header + start;
        const end = begin + length;
        const spans = [];
        // A map-bound initialized CRT word is data, even when it is in CODE.
        const seen = new Set();
        for (const [, segment, offset] of runtimeWords) {
            if (parseInt(segment, 16) !== Number(name.slice(2))) continue;
            const first = begin + parseInt(offset, 16);
            if (seen.has(first) || first < begin || first + 2 > end ||
                data[first] !== 0xff || data[first + 1] !== 0xff) continue;
            seen.add(first);
            spans.push([first, first + 2]);
            provenRuntimeData.push({ segment: name, symbol: '__wflags', first, end: first + 2 });
        }
        // An opcode-looking byte is excluded only after the table and targets are proven.
        const base = neMode ? begin : begin - (start & 15);
        spans.push(...findSwitchTables(data, begin, end, base, name, provenSwitchTables));
        spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        let cursor = begin;
        for (const [first, last] of spans) {
            if (first > cursor) scan(cursor, first, name);
            cursor = Math.max(cursor, last);
        }
        if (cursor < end) scan(cursor, end, name);
    }
    return {
        binarySha256: createHash('sha256').update(data).digest('hex'),
        format: neMode ? 'NE' : 'MZ',
        codeSegments: segments.length,
        codeBytes: segments.reduce((sum, segment) => sum + segment.length, 0),
        decodedInstructions,
        candidateCount: candidates.length,
        candidates, provenSwitchTables, provenRuntimeData,
        scope: 'CODE scan excluding range/target-proven switch tables; not dynamic execution coverage',
    };
}

function main() {
    const { values: args } = parseArgs({
        options: { directory: { type: 'string' }, ne: { type: 'string' }, output: { type: 'string' } },
    });
    if (Boolean(args.directory) === Boolean(args.ne)) throw new Error('Select exactly one MZ directory or NE executable');
    if (!args.output) throw new Error('Supply --output.');
    const output = path.resolve(args.output);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    const parent = fs.realpathSync(path.dirname(output));
    const relative = path.relative(build, parent);
    if (path.isAbsolute(relative) || relative === '..' || relative.startsWith('..' + path.sep) ||
        fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink()) {
        throw new Error('ISA audit output must be below build.');
    }
    const report = audit(args.ne || path.join(args.directory, 'mysmb-dos16.exe'), Boolean(args.ne));
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    const { candidates, provenSwitchTables, provenRuntimeData, ...summary } = report;
    console.log(JSON.stringify(summary));
}

module.exports = { inspectLine };
if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
