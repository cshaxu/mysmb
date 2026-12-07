'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { compareRam, check, counts, excluded, hex, ranges, readFrames, recorderDirectory } =
    require('./area/area_route_records.js');

const whirlpool = { ProcessWhirlpools: 0xb7b8, WhLoop: 0xb7c7, NextWh: 0xb7f1, ExitWh: 0xb7f4,
    WhirlpoolActivate: 0xb7f5, LeftWh: 0xb828, SetPWh: 0xb839, WhPull: 0xb83b };
const tail = { NoChgMus: 0xaf52, CycleTwo: 0xaf5d, ClrPlrPal: 0xaf64, SaveAB: 0xaf67,
    UpdScrollVar: 0xaf6f, RunParser: 0xaf8f, ExitEng: 0xaf92 };
const cannon = { ProcessCannons: 0xb9bc, ThreeSChk: 0xb9c3, FireCannon: 0xb9e9, Chk_BB: 0xba1a,
    Next3Slt: 0xba2d, ExCannon: 0xba30, BulletBillHandler: 0xba33, SetupBB: 0xba4d, ChkDSte: 0xba6a,
    BBFly: 0xba73, RunBBSubs: 0xba76, KillBB: 0xba85, NoRunCode: 0xc8d6, EraseEnemyObject: 0xc998,
    CheckForBulletBillCV: 0xe8be, SBBAt: 0xe8cd };
const cannonBranches = [0xb9bf, 0xb9c7, 0xb9d4, 0xb9da, 0xb9df, 0xb9ec, 0xba1e, 0xba25, 0xba2e,
    0xba36, 0xba3a, 0xba43, 0xba4a, 0xba5b, 0xba6e, 0xe8c0, 0xe8c9];
const slotCalls = [[0xaefe, 1], [0xb624, 1], [0xaf03, 6], [0xc047, 6], [0x84c3, 6], [0xbe70, 2]];
const display = values => Object.fromEntries([...values].map(([pc, value]) => ['0x' + hex(pc), value]));
const compared = { persistentBytesPerSample: 1782, outputExceptions: [] };
const configs = {
    environment: { nodes: whirlpool, routes: 12, identical: true,
        branches: [0xb7bb, 0xb7c3, 0xb7d3, 0xb7e4, 0xb7ef, 0xb7f2, 0xb80d, 0xb818, 0xb82c] },
    slots: { routes: 2, identical: true, branches: [] },
    tail: { nodes: tail, routes: 15, identical: true, branches: [],
        required: [0xaf3f, 0xaf44, 0xaf48, 0xaf4d, 0xaf59, 0xaf79, 0xaf80] },
    warp: { routes: 10, branches: [0xb7a7, 0xb7ad], rom: true },
    cannon: { nodes: cannon, routes: 25, identical: true, branches: cannonBranches,
        required: [...cannonBranches.slice(0, 15), 0xe8c9], rom: true },
};

function checkRom(mode, file) {
    const image = fs.readFileSync(file);
    check(image.subarray(0, 4).equals(Buffer.from([78, 69, 83, 26])) &&
        image[4] === 2 && !(image[6] & 4), 'Invalid engine route ROM');
    const prg = image.subarray(16, 32784);
    function vector(address, targets) {
        check(targets.every((target, index) => prg.readUInt16LE(address - 0x8000 + 2 * index) === target),
            'ROM vector differs at $' + hex(address));
    }
    if (mode === 'warp') {
        vector(0xc892, [0xc8e0, 0xc935, 0xd295, ...Array(4).fill(0xc8d6), ...Array(8).fill(0xc947),
            0xc8d6, ...Array(7).fill(0xc965), 0xc94d, 0xc94d, 0xd065, 0xbc85, 0xb94b,
            0xc8d6, 0xd2d9, 0xb8ba, 0xc8d6, 0xb7a4, 0xc8d7]);
        vector(0xc90a, [...Array(5).fill(0xca77), 0xc9d8, 0xca77, 0xcb89, 0xcc36, 0xc934,
            0xcc4a, 0xcc4a, 0xc9b0, 0xd3b0, 0xcaf9, 0xcaff, 0xcb25, 0xcf28, 0xca77, 0xc934, 0xcedf]);
    } else {
        check(prg.subarray(0x39ba, 0x39bc).equals(Buffer.from([15, 7])) &&
            prg.subarray(0x3a31, 0x3a33).equals(Buffer.from([24, 232])), 'Cannon ROM table differs');
        for (const id of [0x17, 0x18, 0x19, 0x1a, 0x23, 0x30, 0x33]) vector(0xc892 + (id - 0x14) * 2, [0xc8d6]);
    }
}

function checkScenario(mode, number, hits, fallthrough, other, ram) {
    if (mode === 'slots') {
        check(slotCalls.every(([pc, total]) => hits.get(pc) === total) &&
            fallthrough.get(0xaf0e) === 1 && other.get(0xaf0e) === 5, number + ': wrong slot loop counts');
    }
    if (mode === 'warp') {
        const erased = number < 6 || number === 9;
        const slot = number < 6 ? number : 0;
        check(hits.get(0xb7a4) === 1 && (hits.get(0xc998) || 0) === Number(erased), number + ': wrong warp calls');
        check(ram[0xf + slot] === Number(!erased) &&
            ram[0x6d6] === (number === 5 ? 0 : erased ? 0x80 : 0x7f), number + ': wrong warp state');
    }
    if (mode === 'cannon') {
        if (number >= 18) check(hits.get(0xc8d6) === 1, number + ': missed NoRunCode');
        if (number === 16 || number === 17) {
            check(hits.get(0xc998) === 1 && ram[0x78a] === 0 && ram[0x78e] !== 0,
                number + ': wrong erase state');
        }
    }
}

function run(directory, mode, config) {
    const visited = new Set();
    const branches = new Map(config.branches.map(pc => [pc, [0, 0]]));
    for (const number of ranges(0, config.routes)) {
        const input = (kind, extension) => path.join(directory, mode + '-' + kind + '-' + number + extension);
        const original = readFrames(input('rom', '.msfr'), 'rom', 1)[0];
        const origRam = original.subarray(4, 2052);
        const coverage = input('pc', '.csv');
        const hits = counts(coverage, 'pc', 'hits');
        const fallthrough = counts(coverage, 'pc', 'fallthrough2');
        const other = counts(coverage, 'pc', 'other');
        for (const [pc, total] of hits) {
            if (total > 0) visited.add(pc);
            if (mode === 'tail' && pc >= 0xaf3b && pc <= 0xaf92 && !branches.has(pc)) branches.set(pc, [0, 0]);
            if (!branches.has(pc)) continue;
            const pair = branches.get(pc);
            pair[0] += fallthrough.get(pc);
            pair[1] += other.get(pc);
        }
        checkScenario(mode, number, hits, fallthrough, other, origRam);
        const native = [32, 64].map(bits => {
            const frame = readFrames(input('native' + bits, '.msfn'), 'native', 1)[0];
            compareRam(origRam, frame.subarray(4, 2052), offset => excluded.has(offset), mode + ' ' + number + '/' + bits);
            check(original.subarray(2052).equals(frame.subarray(2052)), mode + ' ' + number + '/' + bits + ': output');
            return frame;
        });
        if (config.identical) check(native[0].equals(native[1]), number + ': native width mismatch');
    }
    for (const [name, pc] of Object.entries(config.nodes || {})) check(visited.has(pc), 'Missing original entry ' + name);
    for (const pc of config.required || config.branches) {
        check(branches.get(pc)?.every(Boolean), 'Missing branch outcome at $' + hex(pc));
    }
    return display(branches);
}

function report(mode, coverage) {
    switch (mode) {
    case 'environment':
        return [{ nodes: Object.keys(whirlpool), originalRoutes: 12, nativeRuns: 24, ...compared, branchCoverage: coverage,
            limits: 'Controlled PlayerChangeSize idle-return route; no claim of ordinary water-level playthrough or whole GameEngine conformance. Cannon dependency and combined delivery remain pending.' },
        'Whirlpool: eight labels reached, nine branches both ways; 12 ROM routes match both widths'];
    case 'tail':
        return [{ nodes: Object.keys(tail), routes: 15, widthRuns: 30, ...compared, branchCoverage: coverage,
            limits: 'GameEngine/ProcELoop incomplete: actor/cannon/whirlpool and block call boundaries are not certified. Controller-six parser early return is covered by source audit and isolated unit tests, not these NMI fixtures.' },
        'Engine tail: seven nodes, 15 original NMI routes, 30 width runs; persistent RAM and full output match'];
    case 'slots':
        return [{ routes: 2, widthRuns: 4, ...compared, originalCallCounts: display(slotCalls),
            limits: 'Inactive enemies and inactive/active floatey numbers only. PC totals do not prove call order; engine_slots_smoke observes native order against source. GameEngine and child interiors remain incomplete; no node completion is assigned here.' },
        'Two original slot routes, four native runs: persistent RAM and full output match'];
    case 'warp':
        return [{ nodes: ['WarpZoneObject'], originalRoutes: 10, nativeRuns: 20, vectorEntries: 34,
            movementVectorEntries: 21, ...compared, branchCoverage: coverage,
            limits: 'Controlled NMI input; other vector targets and GameEngine are not certified by these routes.' },
        'Warp: ten original routes match both widths; both branches covered; 34 ROM vector entries bound'];
    case 'cannon':
        return [{ codeNodes: Object.keys(cannon), dataNodes: ['CannonBitmasks', 'BulletBillXSpdData'],
            originalRoutes: 25, widthRuns: 50, ...compared, branchCoverage: coverage,
            limits: 'Source-valid hard-mode selector 0/1. Player collision uses an existing child and is inactive in these controlled routes; no certification of its contact semantics, other graphics branches, full enemy dispatch or GameEngine is implied.' },
        'Cannon and child correction: 25 original routes, 50 native runs; persistent RAM and full output match'];
    }
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(configs, mode) && input && !extra.length && Boolean(rom) === Boolean(configs[mode].rom),
        'Usage: node verify_engine_frame_routes.js <environment|tail|slots|warp|cannon> <build-dir> [rom]');
    const directory = recorderDirectory(input);
    const config = configs[mode];
    if (config.rom) checkRom(mode, rom);
    const [summary, message] = report(mode, run(directory, mode, config));
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(message);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
