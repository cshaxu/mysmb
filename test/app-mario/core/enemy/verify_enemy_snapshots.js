'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { counts } = require('../area/area_route_records.js');
const { addresses, nativeCheck, originalProgram, sameFiles, check, h, ranges,
    recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const movementNodes = { MoveD_EnemyVertically: 0xbf63, MoveFallingPlatform: 0xbf6b, ContVMove: 0xbf6d,
    MoveNormalEnemy: 0xca77, FallE: 0xca98, MEHor: 0xcaaf, SlowM: 0xcab2, SteadM: 0xcab4, AddHS: 0xcabb,
    ReviveStunned: 0xcac8, SetRSpd: 0xcadf, MoveDefeatedEnemy: 0xcae5, ChkKillGoomba: 0xcaeb, NKGmba: 0xcaf8 };
const backgroundNodes = { ExEBG: 0xdfb8, EnemyToBGCollisionDet: 0xdfc1, DoIDCheckBGColl: 0xdfd8,
    HBChk: 0xdfdf, CInvu: 0xdfe6, YesIn: 0xdff2, ExEBGChk: 0xe066, SubtEnemyYPos: 0xe15b, EnemyJump: 0xe163,
    DoSide: 0xe182, DoEnemySideCheck: 0xe0fe, SdeCLoop: 0xe10a, NextSdeC: 0xe11c, ExESdeC: 0xe123 };
const backgroundBranches = [0xdfc5, 0xdfca, 0xdfd0, 0xdfd6, 0xdfda, 0xdfe1, 0xdfe8, 0xdfec, 0xdff0,
    0xe102, 0xe10e, 0xe115, 0xe11a, 0xe121, 0xe166, 0xe16f, 0xe174, 0xe179];
const isBranch = (prg, pc) => [0x10, 0x30, 0x50, 0x70, 0x90, 0xb0, 0xd0, 0xf0].includes(prg[pc - 0x8000]);

function checkTable(prg, pc, expected) {
    check(prg.subarray(pc - 0x8000, pc - 0x8000 + expected.length).equals(Buffer.from(expected)), 'Wrong table at ' + h(pc));
}

function checkSnapshot(data, mode, number) {
    const header = mode === 'movement' ? [77, 83, 78, 77, 1, 0, 0, 0] : [77, 83, 78, 66, 1, 0, 0, 0];
    check(data.length === 4104 && data.subarray(0, 8).equals(Buffer.from(header)), 'Invalid enemy snapshot');
    if (number >= 56 && number < 60) check(data[16] === 5 && data[8 + 0x1b] === 0x2e, 'Wrong movement owner or state');
    if (mode === 'background') {
        if (number >= 60 && number < 64) check(data[2056 + 0xeb] === (number === 60 ? 2 : 0), 'Incorrect side speed');
        if (number === 60) check(data[2056 + 0x46] === 1 && data[2056 + 0x58] === 8, 'Incorrect side recovery');
        if (number === 64) check(data[8 + 0xcf] < 0x20 && data[8 + 0xeb] === data[2056 + 0xeb], 'Wrong low Y witness');
    }
}

function source(directory, prior, movement, mode, number) {
    if (mode === 'movement') {
        if (number < 32) return [path.join(prior, 'normal-pc-' + number + '.csv'),
            path.join(prior, 'normal-rom-' + number + '.msfr')];
        return [path.join(directory, 'normal-' + number + '.csv'), null];
    }
    if (number < 56) return [path.join(prior, 'background-pc-' + number + '.csv'),
        path.join(prior, 'background-rom-' + number + '.msfr')];
    if (number < 60) return [path.join(movement, 'normal-' + number + '.csv'),
        path.join(movement, 'normal-' + number + '.msfr')];
    return [path.join(directory, 'background-' + number + '.csv'), path.join(directory, 'unobserved-' + number + '.msfr')];
}

function boundaries(directory, prior, movement, mode, prg) {
    const moving = mode === 'movement';
    const nodes = moving ? movementNodes : backgroundNodes;
    const cases = moving ? [...ranges(0, 32), ...ranges(56, 60)] : ranges(32, 65);
    const snapshots = [];
    const visits = new Map();
    const branches = new Map(moving ? [] : backgroundBranches.map(pc => [pc, [0, 0]]));
    if (moving) checkTable(prg, 0xc9d0, [0, 0xe8, 0, 0x18, 8, 0xf8, 12, 0xf4]);
    for (const number of cases) {
        const prefix = moving ? 'normal' : 'background';
        const file = suffix => path.join(directory, prefix + '-' + number + '.' + suffix);
        const data = fs.readFileSync(file('bin'));
        checkSnapshot(data, mode, number);
        const [coverage, priorFrame] = source(directory, prior, movement, mode, number);
        if (priorFrame) sameFiles([file('msfr'), priorFrame]);
        const fall = counts(coverage, 'pc', 'fallthrough2');
        const taken = counts(coverage, 'pc', 'other');
        for (const [pc, count] of counts(coverage, 'pc', 'hits')) {
            if (!count) continue;
            visits.set(pc, (visits.get(pc) || 0) + count);
            if (moving && ((pc >= 0xca77 && pc <= 0xcaf8) || (pc >= 0xbf63 && pc <= 0xbf6d)) &&
                    isBranch(prg, pc) && !branches.has(pc)) branches.set(pc, [0, 0]);
            if (branches.has(pc)) {
                check(isBranch(prg, pc), 'Wrong source branch at ' + h(pc));
                const pair = branches.get(pc);
                pair[0] += fall.get(pc);
                pair[1] += taken.get(pc);
            }
        }
        for (const bits of [32, 64]) {
            const exe = (moving ? 'movement-check' : 'normal_movement_snapshot_check') + bits + '.exe';
            nativeCheck(path.join(directory, exe), [file('bin')], [0]);
        }
        snapshots.push({ case: number, sha256: digest(data) });
    }
    requireHits(visits, Object.values(nodes), mode);
    for (const [pc, [fall, taken]] of branches) {
        check((fall > 0 && taken > 0) || (moving ? pc === 0xcaad && !fall && taken > 0 :
            pc === 0xe166 && fall > 0 && !taken), 'Wrong source witness at ' + h(pc));
    }
    const result = { nodes: moving ? [...Object.keys(nodes), 'XSpeedAdderData', 'RevivedXSpeed'] : nodes,
        originalEntries: cases.length, nativeChecks: cases.length * 2, persistentBytes: 1782,
        branches: addresses(branches), snapshots, wholeFrameClaim: false,
        limits: moving ? 'Entry-to-natural-return proof of received movement nodes; graphics, callers and complete game execution remain separate.' :
            'Entry/side-loop proof with declared child handoffs; walking, hammer, bump, graphics and parent callers remain separate.' };
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(moving ? 'Sixteen nodes: 36 original entries, 72 native boundary checks; source tables and branches verified.' :
        'Fourteen labels reached; 33 original boundaries, 66 native checks; branch and observer checks pass.');
}

function loop(directory, prg, assets) {
    checkTable(prg, 0xc06b, [3, 3, 6, 6, 6, 6, 6, 6, 7, 7, 7]);
    checkTable(prg, 0xc076, [5, 9, 4, 5, 6, 8, 9, 10, 6, 11, 16]);
    checkTable(prg, 0xc081, [64, 176, 176, 128, 64, 64, 128, 64, 240, 240, 240]);
    checkTable(prg, 0x9bf8, [18, 54, 14, 14, 14, 50, 50, 50, 10, 38, 64]);
    const file = name => path.join(directory, name);
    const branches = Object.entries(JSON.parse(fs.readFileSync(file('loop-branch-audit.json'), 'utf8')));
    check(branches.length === 18, 'Incomplete loop branch audit');
    for (const [pc, [hits, fallthrough, taken]] of branches) {
        check(hits && taken && (fallthrough || pc === '0xc113'), 'Missing loop branch evidence at ' + pc);
    }
    let callerMatches = 0;
    let actualMatches = 0;
    let actualFailures = 0;
    for (const bits of [32, 64]) {
        for (const name of ['loop', 'dispatch', 'cannon']) nativeCheck(file(name + bits + '.exe'), [], [0], 20000);
        const actualExe = file('actual-loop' + bits + '.exe');
        for (const number of ranges(0, 96)) {
            const snapshot = file('loop-' + number + '.bin');
            const calls = file('loop-' + number + '.calls');
            const expected = number === 93 || number === 95 ? 1 : 0;
            const caller = nativeCheck(file('check-loop' + bits + '.exe'), [snapshot, calls], [expected], 20000);
            if (caller.exit === 0) callerMatches++;
            const actual = nativeCheck(actualExe, [snapshot], [0, 1], 20000);
            if (!actual.exit) {
                actualMatches++;
                continue;
            }
            actualFailures++;
            check(actual.differences.split('\n').filter(Boolean).every(line => /^(0004|0005|0006|0007)(\s|$)/.test(line)),
                'Unexpected enemy scratch change');
            const child = nativeCheck(actualExe, [file('child-' + number + '.bin')], [actual.exit], 20000);
            check(child.differences === actual.differences, 'Full loop and child diagnostics differ');
        }
    }
    for (const artifact of JSON.parse(fs.readFileSync(file('artifacts.json'), 'utf8'))) {
        check([32, 64].includes(artifact.bits), 'Invalid archived product width');
        const data = fs.readFileSync(path.join(assets, 'mysmb' + artifact.bits + '.exe'));
        check(data.length === artifact.bytes && digest(data) === artifact.sha256, 'Archived product binding differs');
    }
    check(callerMatches === 188 && actualMatches === 12 && actualFailures === 180, 'Wrong retained loop accounting');
    const rawBytes = fs.readdirSync(directory).filter(name => /\.(bin|calls|msfr|csv)$/.test(name))
        .reduce((total, name) => total + fs.statSync(file(name)).size, 0);
    check(rawBytes < 4000000, 'Evidence exceeds loop byte limit');
    console.log('Caller checks 188/192; actual checks 12/192; 180 exact child differences retained.');
    console.log('Seventeen two-outcome branches, unconditional branch, four tables, native checks and artifacts verified.');
}

try {
    const [mode, input, ...args] = process.argv.slice(2);
    check(input && ((mode === 'loop' && args.length >= 1 && args.length <= 2) ||
        (mode === 'movement' && args.length === 2) || (mode === 'background' && args.length === 3)),
    'Usage: <loop> <dir> <rom> [assets-dir], <movement> <dir> <prior> <rom>, or <background> <dir> <prior> <movement> <rom>');
    const directory = recorderDirectory(input);
    if (mode === 'loop') loop(directory, originalProgram(args[0]),
        args[1] || path.resolve(__dirname, '../../../../assets/mario'));
    else boundaries(directory, recorderDirectory(args[0]), mode === 'background' ? recorderDirectory(args[1]) : null,
        mode, originalProgram(args.at(-1)));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
