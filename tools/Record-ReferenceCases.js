'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ramBytes = 2048;
const setupBytes = 8;
const replyBytes = 3 + ramBytes;

const routes = {
    'enemy-jump': {
        magic: 'MSJP', entry: 0xe163, registers: [0, 2, 0],
        cases: [0x00, 0x06, 0x20, 0x20].map((y, index) => [
            [0x00d1, y], [0x00a2, [0x80, 0, 1, 1][index]], [0x0048, 1],
            [0x0510, index === 3 ? 0x51 : 0],
        ]),
    },
    'enemy-landing': {
        magic: 'MSLD', entry: 0xe14f, registers: [0, 2, 0],
        cases: [0x4f, 0xf0].map(y => [
            [0x00d1, y], [0x00a2, 0x81], [0x0436, 0x7e], [0x0419, 0x66],
        ]),
    },
    'player-difference': {
        magic: 'MSPD', entry: 0xe143, registers: [0, 3, 0],
        cases: [[0x20, 0x10, 2, 1], [0x10, 0x20, 2, 1], [0, 0xff, 0, 1], [0xff, 0, 0x0f, 0]]
            .map(([enemyX, playerX, enemyPage, playerPage]) => [
                [0x008a, enemyX], [0x0086, playerX], [0x0071, enemyPage], [0x006d, playerPage], [0, 0x55],
            ]),
    },
    'check-under-enemy': {
        magic: 'MSHB', entry: 0xe1ae, registers: [0x77, 2, 0x22],
        cases: [[0, 0, 0, 0x0510, 0], [0x20, 0, 0x20, 0x0510, 0],
            [0x20, 0, 0x20, 0x0510, 0x23], [0xf8, 0, 0x20, 0x0600, 0x51], [0x20, 1, 0xd0, 0x0510, 0x62]]
            .map(([x, page, y, slot, tile]) => [[0x0089, x], [0x0070, page], [0x00d1, y], [slot, tile]]),
    },
    'hammer-background': {
        magic: 'MSHB', entry: 0xe185, registers: [0, 2, 0],
        cases: [[0, 0x20, 0, 0], [0x20, 0, 0, 0], [0x20, 0, 0, 0x23], [0x20, 0x89, 0, 0x51], [0x20, 0x80, 1, 0x51]]
            .map(([y, state, timer, tile]) => [[0x00d1, y], [0x0020, state], [0x078c, timer], [0x0510, tile]]),
    },
    'fireball-background': {
        magic: 'MSFC', entry: 0xe1c8, registers: [0x77, 0, 0x22],
        short: true,
        cases: [
            [0x17, 0, 0, 1], [0x50, 0, 0, 1], [0x50, 0xc2, 0, 1],
            [0x50, 0x51, 0, 0], [0x50, 0x51, 0x80, 0],
            [0x50, 0x51, 0, 1], [0x50, 0x60, 0, 1],
        ].map(([y, tile, speed, bounce]) => [
            [0x008d, 0x40], [0x00d5, y], [0x00a6, speed], [0x003a, bounce],
            [0x0024, 1], [0x0534, tile],
        ]),
    },
};

function makeRequest(route) {
    const cases = route.cases.map(writes => {
        const request = Buffer.alloc(setupBytes + ramBytes);
        request.writeUInt16LE(route.entry, 0);
        request.writeUInt16LE(0x8001, 2);
        request.set([...route.registers, 0xfd], 4);
        for (const [address, value] of writes) request[setupBytes + address] = value;
        request[setupBytes + 0x01ff] = 0x80;
        return request;
    });
    return { cases, bytes: Buffer.concat([Buffer.from([cases.length]), ...cases]) };
}

function encodeRecords(route, cases, reply) {
    if (reply.length !== cases.length * replyBytes) throw Error('Incomplete native reference reply');
    const records = cases.map((request, index) => {
        const state = reply.subarray(index * replyBytes, (index + 1) * replyBytes);
        if (state.readUInt16LE(1) !== 0x8001) throw Error(`Unexpected return PC in case ${index}`);
        const header = Buffer.alloc(route.short ? 2 : 16);
        if (route.short) header[0] = 6;
        else {
            header.writeUInt16LE(route.entry, 0);
            header[3] = route.registers[1];
            header[6] = state[0];
            header[11] = index;
            state.copy(header, 12, 1, 3);
        }
        return Buffer.concat([header, request.subarray(setupBytes), state.subarray(3)]);
    });
    return Buffer.concat([Buffer.from(route.magic), Buffer.from([1, cases.length, 0, 0]), ...records]);
}

function validateOutput(output) {
    const build = fs.realpathSync(path.join(__dirname, '..', 'build'));
    const directory = fs.realpathSync(path.dirname(output));
    const relative = path.relative(build, directory);
    if (path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) {
        throw Error('Reference output must be below the repository build directory');
    }
    return path.join(directory, path.basename(output));
}

function main(args) {
    const [mode, runner, rom, destination] = args;
    if (args.length !== 4 || !Object.hasOwn(routes, mode)) {
        console.error('Usage: node tools/Record-ReferenceCases.js <route> <runner> <rom> <output>');
        console.error(`Routes: ${Object.keys(routes).join(', ')}`);
        return 64;
    }
    const output = validateOutput(destination);
    const work = fs.mkdtempSync(path.join(path.dirname(output), 'reference-cases-'));
    try {
        const request = path.join(work, 'request');
        const response = path.join(work, 'reply');
        const route = routes[mode];
        const { cases, bytes } = makeRequest(route);
        fs.writeFileSync(request, bytes);
        const result = spawnSync(runner, [rom, request, response], { timeout: 30000, stdio: 'inherit', windowsHide: true });
        if (result.error) throw result.error;
        if (result.status !== 0) return result.status ?? 66;
        const encoded = encodeRecords(route, cases, fs.readFileSync(response));
        const staged = path.join(work, 'record');
        fs.writeFileSync(staged, encoded);
        fs.renameSync(staged, output);
        return 0;
    } finally {
        fs.rmSync(work, { recursive: true, force: true });
    }
}

try {
    process.exitCode = main(process.argv.slice(2));
} catch (error) {
    console.error(error.message);
    process.exitCode = error.code === 'ETIMEDOUT' ? 66 : 65;
}
