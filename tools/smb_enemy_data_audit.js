'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { indexListing, readNrom } = require('./smb_asm_index.js');

function check(ok, message) {
    if (!ok) throw new Error(message);
}

function recordLayout(data, allowSuffix = false) {
    const counts = { ordinary: 0, page: 0, destination: 0 };
    const destinations = [];
    for (let offset = 0; offset < data.length;) {
        const first = data[offset];
        if (first === 255) {
            check(allowSuffix || offset === data.length - 1, 'Bytes after enemy stream terminator');
            return { counts, destinations };
        }
        const row = first & 15;
        const size = row === 14 ? 3 : 2;
        check(offset + size < data.length, 'Truncated record or missing terminator');
        if (row === 14) {
            counts.destination++;
            destinations.push([offset, data[offset + 1], data[offset + 2]]);
        } else if (row === 15) {
            counts.page++;
        } else {
            counts.ordinary++;
        }
        offset += size;
    }
    throw new Error('Missing enemy stream terminator');
}

function checkLiteralSpan(prg, start, end, lines) {
    const values = [];
    for (const raw of lines) {
        const code = raw.split(';', 1)[0].trim();
        if (!code) continue;
        const match = /^\.byte\s+(.+)$/i.exec(code);
        check(match, 'Unexpected directive in enemy data span');
        for (const operand of match[1].split(',')) {
            const token = operand.trim();
            check(/^\$[0-9a-fA-F]{2}$/.test(token), 'Nonliteral enemy data byte');
            values.push(parseInt(token.slice(1), 16));
        }
    }
    const data = Buffer.from(values);
    check(start >= 0x8000 && end <= 0x8000 + prg.length && data.length === end - start &&
        prg.subarray(start - 0x8000, end - 0x8000).equals(data), 'Enemy data assembly/ROM binding mismatch');
    return data;
}

function audit(rom, asm) {
    const [prg] = readNrom(rom);
    const { labels, mismatch } = indexListing(rom, asm);
    check(!mismatch, 'Listing opcode mismatch before binding audit');
    const symbols = new Map(labels.map(label => [label[0], label.slice(1)]));
    const streams = labels.filter(([name]) => /^E_(Castle|Ground|Underground|Water)Area\d+$/.test(name));
    check(streams.length === 34, 'Expected exactly 34 original enemy streams');
    const lines = fs.readFileSync(asm, 'latin1').replace(/\r\n?/g, '\n').split('\n');
    const last = symbols.get('L_CastleArea1');
    check(last, 'Missing end of enemy storage');
    const address = value => '0x' + value.toString(16).padStart(4, '0');
    const spans = streams.map(([name, start, line], index) => {
        const [end, nextLine] = index + 1 < streams.length ? streams[index + 1].slice(1) : last;
        const raw = checkLiteralSpan(prg, start, end, lines.slice(line, nextLine - 1));
        // An empty stream may share the preceding stream's terminator.
        const { counts, destinations } = recordLayout(prg.subarray(start - 0x8000, last[0] - 0x8000), true);
        for (const [, pointer] of destinations) {
            check((pointer & 31) < [3, 22, 3, 6][(pointer >> 5) & 3],
                'Destination outside original legal area slots');
        }
        const used = 2 * (counts.ordinary + counts.page) + 3 * counts.destination + 1;
        const sharedLabels = streams.filter(([, offset]) => start < offset && offset < start + used)
            .map(([label]) => label);
        return { label: name, address: address(start), endExclusive: address(start + used), bytes: used,
            storageBytes: raw.length, sharedLabels, records: counts, destinationRecords: destinations.length,
            binding: 'matched', consumerProof: 'pending' };
    });
    const [lowBase, highBase, kindBase] = ['EnemyDataAddrLow', 'EnemyDataAddrHigh', 'EnemyAddrHOffsets']
        .map(name => symbols.get(name)[0] - 0x8000);
    const checked = new Set();
    for (const [kind, family] of ['Water', 'Ground', 'Underground', 'Castle'].entries()) {
        const members = streams.filter(([name]) => name.startsWith('E_' + family + 'Area'));
        let index = streams.indexOf(members[0]);
        check(index >= 0 && prg[kindBase + kind] === index, 'Enemy family base binding mismatch');
        for (const [name, source] of members) {
            const target = prg.readUInt8(lowBase + index) | (prg.readUInt8(highBase + index) << 8);
            check(target === source, 'Enemy pointer target mismatch: ' + name);
            checked.add(index++);
        }
    }
    return { streams: spans, totalBytes: spans.reduce((sum, span) => sum + span.storageBytes, 0),
        pointersChecked: checked.size, completeNodes: 0,
        limitation: 'Binding/framing only; ProcessEnemyData and actor consumers remain unproven.' };
}

module.exports = { audit, checkLiteralSpan, recordLayout };
if (require.main === module) {
    try {
        const { values: args } = parseArgs({ options: { rom: { type: 'string' }, asm: { type: 'string' },
            output: { type: 'string' } } });
        check(args.rom && args.asm && args.output, 'Supply --rom, --asm and --output');
        const build = fs.realpathSync(path.join(__dirname, '../build'));
        const output = path.resolve(args.output);
        const folder = fs.realpathSync(path.dirname(output));
        const relative = path.relative(build, folder);
        check(!path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..' &&
            !fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink(), 'Audit output must remain below build');
        const result = audit(args.rom, args.asm);
        fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n');
        console.log(result.streams.length + ' enemy streams / ' + result.totalBytes +
            ' bytes bound; consumer proof remains pending');
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
