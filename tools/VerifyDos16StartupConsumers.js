'use strict';

const fs = require('node:fs');
const path = require('node:path');

const consumers = new Set([
    '_getenv', '__getenv', '_putenv', '__putenv',
    '_environ', '__environ', '___environ',
    '_envp', '__envp', '___envp', '___argc', '___argv',
]);

function externalNames(file) {
    const raw = fs.readFileSync(file);
    const name = path.basename(file);
    if (raw[0] !== 0x80 && raw[0] !== 0x82) throw new Error('Expected OMF object: ' + name);
    const names = new Set();
    let offset = 0;
    while (offset < raw.length) {
        if (offset + 3 > raw.length) throw new Error('Truncated OMF header: ' + name);
        const kind = raw[offset];
        const length = raw.readUInt16LE(offset + 1);
        const end = offset + 3 + length;
        if (length < 1 || end > raw.length) throw new Error('Truncated OMF record: ' + name);
        const body = raw.subarray(offset + 3, end - 1);
        offset = end;
        if (kind !== 0x8c && kind !== 0xb4) continue;
        let cursor = 0;
        while (cursor < body.length) {
            const size = body[cursor++];
            if (cursor + size >= body.length) throw new Error('Truncated external name: ' + name);
            const symbol = body.subarray(cursor, cursor + size);
            if (symbol.some(byte => byte > 127)) throw new Error('Invalid external name: ' + name);
            names.add(symbol.toString('ascii'));
            cursor += size;
            cursor += body[cursor] & 0x80 ? 2 : 1;
            if (cursor > body.length) throw new Error('Truncated type index: ' + name);
        }
    }
    return names;
}

try {
    const objects = process.argv.slice(2);
    if (!objects.length) throw new Error('Supply at least one OMF object.');
    const consumerHits = [];
    for (const file of objects) {
        const found = [...externalNames(file)].filter(name => consumers.has(name.toLowerCase())).sort();
        if (found.length) consumerHits.push({ object: path.basename(file), consumers: found });
    }
    console.log(JSON.stringify({ objectsChecked: objects.length, consumerHits }));
    if (consumerHits.length) throw new Error('Review DOS startup hooks before adding CRT vector consumers.');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
