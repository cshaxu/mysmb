'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

function check(condition, message) {
    if (!condition) throw new Error(message);
}

function readRecord(data, position, source) {
    check(position + 3 <= data.length, 'Truncated OMF header: ' + source);
    const type = data[position];
    const length = data.readUInt16LE(position + 1);
    const end = position + 3 + length;
    check(length >= 1 && end <= data.length, 'Malformed OMF record: ' + source);
    return { type, end, payload: data.subarray(position + 3, end - 1) };
}

function libraryMembers(file) {
    const data = fs.readFileSync(file);
    const first = readRecord(data, 0, file);
    check(first.type === 0xf0, 'Expected OMF library: ' + file);
    const page = first.end;
    let position = page;
    const result = [];
    // The librarian page size determines each member header position.
    while (position < data.length && data[position] !== 0xf1) {
        const header = readRecord(data, position, file);
        check(header.type === 0x80 || header.type === 0x82, 'Expected OMF module header: ' + file);
        const size = header.payload[0];
        check(size + 1 === header.payload.length, 'Invalid OMF module name extent: ' + file);
        result.push(header.payload.toString('latin1', 1));
        position = header.end;
        while (true) {
            const record = readRecord(data, position, file);
            position = record.end;
            if (record.type === 0x8a || record.type === 0x8b) break;
        }
        position = Math.ceil(position / page) * page;
    }
    check(result.length, 'No source members found: ' + file);
    return result;
}

function inputName(source) {
    const name = source.replace(/\\/g, '/');
    const object = path.posix.basename(name).replace(/\.[^.]+$/, '.obj');
    if (name.startsWith('local-rom/') || name.includes('/local-rom/')) return object;
    if (name.includes('/src/lib/kvm/')) return 'kvm_' + object;
    if (name.includes('/src/lib/dos16/')) return 'dos16_' + object;
    const terminal = name.split('/src/app-mario/')[1];
    check(terminal, 'Unknown OMF module source: ' + name);
    return terminal.replace(/\//g, '_');
}

function number(index) {
    return String(index).padStart(2, '0');
}

function patchObject(source, bucket) {
    const data = fs.readFileSync(source);
    let position = 0;
    const records = [];
    let names = 0;
    while (position < data.length) {
        const record = readRecord(data, position, source);
        position = record.end;
        let payload = record.payload;
        if (record.type === 0x96) {
            let cursor = 0;
            const replacement = [];
            while (cursor < payload.length) {
                const length = payload[cursor++];
                check(cursor + length <= payload.length, 'Truncated OMF name: ' + source);
                let name = payload.subarray(cursor, cursor + length);
                cursor += length;
                if (name.toString('latin1').endsWith('_TEXT')) {
                    name = Buffer.from('P' + number(bucket) + 'TEXT', 'ascii');
                    names++;
                }
                replacement.push(Buffer.from([name.length]), name);
            }
            payload = Buffer.concat(replacement);
        }
        const frame = Buffer.alloc(3);
        frame[0] = record.type;
        frame.writeUInt16LE(payload.length + 1, 1);
        let checksum = frame[0] + frame[1] + frame[2];
        for (const byte of payload) checksum += byte;
        records.push(frame, payload, Buffer.from([-checksum & 0xff]));
    }
    check(names === 1, 'Expected one *_TEXT name: ' + source);
    return Buffer.concat(records);
}

function main() {
    const { values: args } = parseArgs({ options: {
        input: { type: 'string' }, output: { type: 'string' },
        stack: { type: 'string' }, direct: { type: 'string', multiple: true, default: [] },
    } });
    check(args.input && args.output && args.stack, 'Supply --input, --output and --stack.');
    const input = fs.realpathSync(args.input);
    const output = path.resolve(args.output);
    const build = fs.realpathSync(path.join(__dirname, '../build'));
    const relative = path.relative(build, input);
    check(!path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..' &&
        path.dirname(output) === input && output !== build &&
        !fs.lstatSync(output, { throwIfNoEntry: false })?.isSymbolicLink(),
    'OMF stage must be a child of its build input directory');
    function inputFile(name) {
        check(name !== '.' && name !== '..' && name === path.basename(name), 'Expected a private object file name');
        const file = fs.realpathSync(path.join(input, name));
        check(path.dirname(file) === input && fs.statSync(file).isFile(), 'Expected a private object file');
        return file;
    }
    const files = new Map();
    const libraries = fs.readdirSync(input).filter(name => /^smbgrp..\.lib$/i.test(name)).sort();
    check(libraries.length > 0, 'No smbgrp??.lib libraries: ' + input);
    const groups = libraries.map((library, bucket) => ({
        library: 'L' + number(bucket) + '.LIB',
        members: libraryMembers(inputFile(library)).map((source, index) => {
            const staged = 'G' + number(bucket) + number(index) + '.OBJ';
            files.set(staged, patchObject(inputFile(inputName(source)), bucket));
            return staged;
        }),
    }));
    const direct = args.direct.map((name, index) => {
        const staged = 'D' + number(index) + '.OBJ';
        files.set(staged, patchObject(inputFile(name), groups.length + index));
        return staged;
    });
    const stack = fs.readFileSync(inputFile(args.stack));
    // Finish validation before replacing the owned staging directory.
    fs.rmSync(output, { recursive: true, force: true });
    const objectDirectory = path.join(output, 'obj');
    fs.mkdirSync(objectDirectory, { recursive: true });
    for (const [name, data] of files) fs.writeFileSync(path.join(objectDirectory, name), data);
    fs.writeFileSync(path.join(output, 'STK.OBJ'), stack);
    fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({ groups, direct, stack: 'STK.OBJ' }, null, 2) + '\n');
    console.log(JSON.stringify({ direct: direct.length, groups: groups.length,
        members: groups.reduce((count, item) => count + item.members.length, 0) }));
}

try {
    main();
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
