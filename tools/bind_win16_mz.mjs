import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

function mz(data) {
    if (data.length < 64 || data[0] !== 0x4d || data[1] !== 0x5a)
        throw new Error('Missing MZ header');
    const last = data.readUInt16LE(2);
    const pages = data.readUInt16LE(4);
    const end = pages * 512 - (last ? 512 - last : 0);
    const start = data.readUInt16LE(8) * 16;
    if (start > end || end > data.length)
        throw new Error('Invalid DOS loaded-image range');
    const relocStart = data.readUInt16LE(24);
    const relocEnd = relocStart + data.readUInt16LE(6) * 4;
    if (relocEnd > start)
        throw new Error('Invalid DOS relocation range');
    return {
        start, end,
        paragraphs: Math.ceil((end - start) / 16),
        relocations: data.subarray(relocStart, relocEnd),
    };
}

export function preserve(stub, hybrid, repair = false) {
    const original = mz(stub);
    const embedded = mz(hybrid);
    const ne = hybrid.readUInt32LE(60);
    if (ne < original.end || ne + 64 > hybrid.length ||
        hybrid[ne] !== 0x4e || hybrid[ne + 1] !== 0x45)
        throw new Error('Missing native NE entry after DOS image');
    const imageBytes = original.end - original.start;
    if (!hybrid.subarray(embedded.start, embedded.start + imageBytes)
        .equals(stub.subarray(original.start, original.end)))
        throw new Error('DOS loaded image changed');
    if (!embedded.relocations.equals(original.relocations))
        throw new Error('DOS relocations changed');
    for (const offset of [14, 16, 20, 22]) {
        if (stub.readUInt16LE(offset) !== hybrid.readUInt16LE(offset))
            throw new Error('DOS CS/IP/SS/SP changed');
    }
    const result = Buffer.from(hybrid);
    for (const offset of [10, 12]) {
        const expected = original.paragraphs + stub.readUInt16LE(offset) - embedded.paragraphs;
        if (expected < 0 || expected > 65535)
            throw new Error('DOS resident allocation cannot be preserved');
        if (repair)
            result.writeUInt16LE(expected, offset);
        else if (hybrid.readUInt16LE(offset) !== expected)
            throw new Error('DOS resident allocation changed');
    }
    return {
        result,
        receipt: {
            dos_image_bytes: imageBytes,
            dos_relocations: original.relocations.length / 4,
            dos_minimum_resident_bytes: (original.paragraphs + stub.readUInt16LE(10) + 16) * 16,
            dos_maximum_resident_bytes: (original.paragraphs + stub.readUInt16LE(12) + 16) * 16,
            ne_offset: ne,
            hybrid_file_bytes: result.length,
        },
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try {
        const { values } = parseArgs({ options: {
            stub: { type: 'string' },
            hybrid: { type: 'string' },
            repair: { type: 'boolean' },
            help: { type: 'boolean' },
        } });
        if (values.help) {
            console.log('Verify the DOS image in a Win16 hybrid: --stub FILE --hybrid FILE [--repair]');
        } else {
            if (!values.stub || !values.hybrid)
                throw new Error('Both --stub and --hybrid are required');
            const { result, receipt } = preserve(
                readFileSync(values.stub), readFileSync(values.hybrid), values.repair);
            if (values.repair)
                writeFileSync(values.hybrid, result);
            console.log(JSON.stringify(receipt, null, 2));
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
