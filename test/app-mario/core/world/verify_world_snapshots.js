'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { decode } = require('../../../../tools/smb_static_analysis.js');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const horizontalNodes = { MoveEnemyHorizontally: 0xbf02, MovePlayerHorizontally: 0xbf09,
    MoveObjectHorizontally: 0xbf0f, SaveXSpd: 0xbf23, UseAdder: 0xbf2c, ExXMove: 0xbf4c };
const verticalNodes = { MovePlayerVertically: 0xbf4d, NoJSChk: 0xbf59, MoveD_EnemyVertically: 0xbf63,
    MoveFallingPlatform: 0xbf6b, ContVMove: 0xbf6d, MoveRedPTroopaDown: 0xbf70, MoveRedPTroopaUp: 0xbf75,
    MoveRedPTroopa: 0xbf77, MoveDropPlatform: 0xbf88, MoveEnemySlowVert: 0xbf8c, SetMdMax: 0xbf8e,
    MoveJ_EnemyVertically: 0xbf92, SetHiMax: 0xbf94, SetXMoveAmt: 0xbf96 };
const gravityNodes = { MaxSpdBlockData: 0xbf9f, ResidualGravityCode: 0xbfa1, ImposeGravityBlock: 0xbfa4,
    ImposeGravitySprObj: 0xbfad, MovePlatformDown: 0xbfb4, MovePlatformUp: 0xbfb7, SetDplSpd: 0xbfc5,
    RedPTroopaGrav: 0xbfd1, ImposeGravity: 0xbfd7, AlterYP: 0xbfe9, ChkUpM: 0xc018, ExVMove: 0xc046 };
const mapNodes = nodes => Object.fromEntries(Object.entries(nodes).map(([key, addr]) => [key, h(addr)]));
const at = (directory, name) => path.join(directory, name);
const recordAt = (directory, mode, number, ext) => at(directory, mode + '-' + number + '.' + ext);

function observations(directory, mode, number, prefix = 'coverage') {
    const record = (name, ext) => recordAt(directory, name, number, ext);
    const snapshot = sameFiles([record(mode, 'bin'), record(prefix, 'bin')]);
    check(snapshot.length === 4104, 'Wrong snapshot size for ' + mode + ' ' + number);
    sameFiles([record(mode, 'msfr'), record(prefix, 'msfr'), record('unobserved', 'msfr')]);
    return snapshot;
}

function horizontal(directory, prg) {
    checkScope(directory, Object.keys(horizontalNodes));
    const branches = branchRanges(prg, [[0xbf02, 0xbf4d]]);
    const visits = new Map();
    const entries = new Map();
    const returns = new Set();
    const gates = new Set();
    for (const number of ranges(0, 96)) {
        const data = observations(directory, 'horizontal', number);
        const entry = data[5];
        entries.set(entry, (entries.get(entry) || 0) + 1);
        returns.add(data[7]);
        if (entry === 1) gates.add(data[8 + 0x70e] !== 0);
        coverage(recordAt(directory, 'horizontal', number, 'csv'), visits, branches);
        for (const bits of [32, 64]) {
            nativeCheck(at(directory, 'horizontal-check' + bits + '.exe'), [recordAt(directory, 'horizontal', number, 'bin')], [0]);
        }
    }
    check(entries.size === 3 && [1, 2, 3].every(entry => entries.get(entry) === 32) && gates.size === 2,
        'Missing horizontal entry or jumpspring gate');
    check(returns.has(0) && [...returns].some(value => value >= 128) && [...returns].some(value => value > 0 && value < 128),
        'Missing signed return-A witness');
    requireHits(visits, Object.values(horizontalNodes), 'horizontal');
    for (const [pc, values] of branches) check(values.every(Boolean), 'Incomplete branch at ' + h(pc));
    console.log('192 actual RAM/return-A matches;', branches.size, 'two-outcome branches; all six nodes reached');
    return { actualMatches: 192, comparedBytes: 1799, returnAMatches: 192, nodes: mapNodes(horizontalNodes),
        branches: addresses(branches), entries: Object.fromEntries(entries), jumpspringBothOutcomes: true, failures: [] };
}

function vertical(directory, prg) {
    checkScope(directory, Object.keys(verticalNodes));
    const edges = [[0xbf52, 0xd0, 0xbf59], [0xbf57, 0xd0, 0xbf4c], [0xbf69, 0xd0, 0xbf6d],
        [0xbf8a, 0xd0, 0xbf8e], [0xbf90, 0xd0, 0xbf96], [0xbf60, 0x4c, 0xbfad], [0xbf6d, 0x4c, 0xbf94],
        [0xbf72, 0x4c, 0xbf77], [0xbf85, 0x4c, 0xbfd1], [0xbf99, 0x20, 0xbfad]];
    for (const [pc, opcode, target] of edges) {
        const entry = decode(prg, pc);
        check(entry?.opcode === opcode && entry.operand === target, 'Changed vertical transfer at ' + h(pc));
    }
    const branches = new Map(edges.slice(0, 5).map(([pc]) => [pc, [0, 0]]));
    const visits = new Map();
    const gates = new Set();
    const failures = [];
    let actualMatches = 0;
    for (const number of ranges(0, 32)) {
        const record = ext => recordAt(directory, 'vertical', number, ext);
        const snapshot = observations(directory, 'vertical', number);
        const children = fs.readFileSync(record('calls'));
        check(snapshot.subarray(0, 5).equals(Buffer.from([77, 83, 86, 80, 1])) && snapshot[5] === Math.floor(number / 4),
            number + ': wrong vertical snapshot');
        check(children.subarray(0, 5).equals(Buffer.from([77, 83, 86, 67, 1])) &&
            children[5] === Number(number !== 2) && children.length === 8 + children[5] * 4098,
        number + ': wrong gravity child count');
        if (number < 4) gates.add(Number(snapshot[8 + 0x747] !== 0) * 2 + Number(snapshot[8 + 0x70e] !== 0));
        coverage(record('csv'), visits, branches);
        for (const bits of [32, 64]) {
            nativeCheck(at(directory, 'vertical-caller' + bits + '.exe'), [record('bin'), record('calls')], [0]);
            const actual = nativeCheck(at(directory, 'vertical-actual' + bits + '.exe'), [record('bin')]);
            if (actual.exit === 0) actualMatches++;
            else failures.push({ case: number, bits, mode: 'actual', ...actual });
        }
    }
    check(gates.size === 4, 'Missing vertical gate pair');
    requireHits(visits, Object.values(verticalNodes), 'vertical');
    for (const [pc, [fallthrough, taken]] of branches) {
        check(taken > 0 && (pc === 0xbf8a || pc === 0xbf90 ? fallthrough === 0 : fallthrough > 0),
            'Wrong vertical branch at ' + h(pc));
    }
    console.log('64 caller matches; actual matches:', actualMatches, '; actual failures:', failures.length);
    return { nodes: mapNodes(verticalNodes), comparedBytes: 1799, callerMatches: 64, actualMatches,
        failures, branches: addresses(branches) };
}

function gravity(directory, prg, previous, listing) {
    checkScope(directory, Object.keys(gravityNodes));
    for (const [pc, bytes] of [[0xbf9f, [6, 8]], [0xbfa1, [0xa0, 0, 0x2c, 0xa0, 1]],
        [0xbfaa, [0xb9, 0x9f, 0xbf, 0x85]], [0xbfb4, [0xa9, 0, 0x2c, 0xa9, 1]]]) {
        const start = pc - 0x8000;
        check(prg.subarray(start, start + bytes.length).equals(Buffer.from(bytes)), 'Wrong residual bytes at ' + h(pc));
    }
    const source = fs.readFileSync(listing, 'latin1').split(/\r?\n/).map(line => line.split(';')[0]).join('\n');
    check((source.match(/\bResidualGravityCode\b/g) || []).length === 1 && /^ResidualGravityCode:/m.test(source),
        'Unexpected symbolic references to residual gravity entry');
    const required = [0xbfe6, 0xc006, 0xc00d, 0xc019, 0xc034, 0xc03b];
    const branches = new Map([...required, 0xbfc1].map(pc => [pc, [0, 0]]));
    const visits = new Map();
    for (const [input, mode] of [[directory, 'gravity'], [previous, 'vertical']]) {
        for (const number of ranges(0, 32)) {
            const snapshot = recordAt(input, mode, number, 'bin');
            if (mode === 'gravity') {
                const data = observations(input, mode, number, 'observed');
                check(data.subarray(0, 5).equals(Buffer.from([77, 83, 57, 80, 1])) && data[5] === Math.floor(number / 8),
                    number + ': wrong gravity snapshot');
            } else {
                check(fs.statSync(snapshot).size === 4104, 'Wrong previous vertical snapshot size');
            }
            coverage(recordAt(input, mode, number, 'csv'), visits, branches);
            for (const bits of [32, 64]) {
                const name = mode === 'gravity' ? 'gravity-check' : 'vertical-actual';
                nativeCheck(at(directory, name + bits + '.exe'), [snapshot], [0]);
            }
        }
    }
    for (const pc of required) {
        check([0x10, 0x30, 0x90, 0xb0, 0xf0].includes(prg[pc - 0x8000]) && branches.get(pc).every(Boolean),
            'Missing gravity branch at ' + h(pc));
    }
    const [fallthrough, taken] = branches.get(0xbfc1);
    check(fallthrough === 0 && taken > 0 && !(visits.get(0xbfa1) || 0), 'Residual entry was observed outside its scope');
    requireHits(visits, Object.values(gravityNodes).slice(2), 'gravity');
    const native = [32, 64].map(bits => {
        const { exit, differences } = nativeCheck(at(directory, 'gravity-smoke' + bits + '.exe'), [], [0]);
        return { bits, output: differences, exit };
    });
    console.log('128 actual gravity matches; six two-outcome branches; residual proof is static/native only');
    return { nodes: mapNodes(gravityNodes), actualMatches: 128, comparedBytes: 1799,
        branches: addresses(required.map(pc => [pc, [visits.get(pc), ...branches.get(pc)]])), failures: [], native,
        residualProof: 'ROM prefix/data and no symbolic incoming edge; native entry plus reached common successor, no forced ROM execution',
        platformResidualArm: 'Native ID29 selection; ordinary ROM paths only take BFC1 branch' };
}

try {
    const [mode, input, ...args] = process.argv.slice(2);
    const modes = { horizontal, vertical, gravity };
    check(Object.hasOwn(modes, mode) && input && args.length === (mode === 'gravity' ? 3 : 1),
        'Usage: node verify_world_snapshots.js <horizontal|vertical> <build-dir> <rom>, or gravity <build-dir> <prior-dir> <rom> <listing>');
    const directory = recorderDirectory(input);
    const result = mode === 'gravity' ? gravity(directory, originalProgram(args[1]), recorderDirectory(args[0]), args[2]) :
        modes[mode](directory, originalProgram(args[0]));
    fs.writeFileSync(at(directory, mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
