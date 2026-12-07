'use strict';

const { ranges, check, hex, counts, readFrames, requireHits } = require('./area/area_route_records.js');

const ram = 4;
const ciram = ram + 2048;
const scalars = ciram + 2048 + 32 + 256 + 14;
const zeroed = bytes => bytes.every(value => value === 0);

function tableInit([reference, native, coverage]) {
    requireHits(counts(coverage, 'pc', 'hits'), [0x8e19, 0x8e2d, 0x8e3b, 0x8e4d, 0x8ee6, 0x8eed], 'Name-table init');
    for (const frame of [readFrames(reference, 'rom', 1)[0], readFrames(native, 'native', 1)[0]]) {
        for (const base of [ciram, ciram + 1024]) {
            check(frame.subarray(base, base + 960).every(value => value === 0x24), 'Wrong name-table tile clear');
            check(zeroed(frame.subarray(base + 960, base + 1024)), 'Wrong attribute-table clear');
        }
        check(zeroed(frame.subarray(ram + 0x300, ram + 0x302)), 'Missing Buffer1 reset');
        check(zeroed(frame.subarray(scalars + 2, scalars + 5)), 'Wrong final PPU name-table/scroll state');
    }
    console.log('InitializeNameTables ROM/native route: PASS');
}

function joypad([reference, native32, native64, coverage]) {
    const entries = [0x8e5c, 0x8e66, 0x8e6a, 0x8e79, 0x8e7b, 0x8e8d];
    requireHits(counts(coverage, 'pc', 'hits'), entries, 'Joypad');
    for (const branch of ['fallthrough2', 'other']) {
        requireHits(counts(coverage, 'pc', branch), [0x8e79], 'Select/Start debounce ' + branch);
    }
    const original = readFrames(reference, 'rom', 120);
    const fields = [0x6fc, 0x6fd, 0x74a, 0x74b].map(value => value + ram).concat(ranges(scalars, scalars + 7));
    for (const native of [native32, native64]) {
        readFrames(native, 'native', 120).forEach((frame, index) => {
            for (const offset of fields) {
                check(frame[offset] === original[index][offset], 'Joypad or PPU scalar differs at frame ' +
                    index + ', record offset $' + hex(offset));
            }
        });
    }
    console.log('joypad ROM/native current-equivalence route: PASS');
}

function verifyPacket([reference, file32, file64, coverage], fixture) {
    const rom = readFrames(reference, 'rom', 1)[0];
    const native32 = readFrames(file32, 'native', 1)[0];
    const native64 = readFrames(file64, 'native', 1)[0];
    requireHits(counts(coverage, 'pc', 'hits'), fixture.entries, 'VRAM ' + fixture.name);
    const data = Buffer.from(fixture.packet);
    check(rom[ram] === data.length && rom[ram + 1] === 3 &&
        rom.subarray(ram + 0x301, ram + 0x301 + data.length).equals(data),
    'Wrong original VRAM ' + fixture.name + ' packet or pointer');
    for (const record of [native32, native64]) {
        check(fixture.offsets.every((offset, index) => record[ciram + offset] === fixture.values[index]),
            'Wrong native VRAM ' + fixture.name + ' packet destinations');
    }
    check(native32.equals(native64), 'Native ' + fixture.name + ' snapshots differ across widths');
}

function vram(args) {
    verifyPacket(args.slice(0, 4), {
        name: 'repeat', offsets: [0, 1, 2], values: [0x29, 0x29, 0x29],
        packet: [0x20, 0, 0x43, 0x29, 0], entries: [0x8e92, 0x8ea7, 0x8ead, 0x8eb2, 0x8eb5, 0x8eed],
    });
    verifyPacket(args.slice(4), {
        name: 'vertical', offsets: [0x10, 0x30, 0x50], values: [0x11, 0x22, 0x33],
        packet: [0x20, 0x10, 0x83, 0x11, 0x22, 0x33, 0], entries: [0x8e92, 0x8ead, 0x8eb5, 0x8eed],
    });
    console.log('VRAM packet ROM/native current-equivalence routes: PASS');
}

try {
    const [mode, ...files] = process.argv.slice(2);
    const modes = { 'init-tables': [3, tableInit], joypad: [4, joypad], vram: [8, vram] };
    if (!Object.hasOwn(modes, mode) || files.length !== modes[mode][0]) {
        console.error('Usage: node verify_nmi_frame_routes.js <init-tables|joypad|vram> <frame and PC files>');
        process.exitCode = 64;
    } else {
        modes[mode][1](files);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
