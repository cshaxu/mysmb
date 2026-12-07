'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const configs = {
    head: { cases: 72, spans: [[0xbced, 0xbd9b]], expectedIds: [1, 2, 3, 4],
        nodes: { PlayerHeadCollision: 0xbced, DBlockSte: 0xbcfa, ChkBrick: 0xbd1a, StartBTmr: 0xbd2c,
            ContBTmr: 0xbd39, PutOldMT: 0xbd40, PutMTileB: 0xbd41, SmallBP: 0xbd61, BigBP: 0xbd62,
            Unbreak: 0xbd78, InvOBit: 0xbd7b, InitBlock_XY_Pos: 0xbd84 },
        tables: { BlockYPosAdderData: '0xbceb' } },
    bump: { cases: 60, spans: [[0xbd9b, 0xbdc0], [0xbdd2, 0xbde8], [0xbdf6, 0xbe02]], expectedIds: [1, 2, 3, 4],
        nodes: { BumpBlock: 0xbd9b, BlockCode: 0xbdbd, MushFlowerBlock: 0xbdd2, StarBlock: 0xbdd5,
            ExtraLifeMushBlock: 0xbdd8, VineBlock: 0xbddf, ExitBlockChk: 0xbde7, BlockBumpedChk: 0xbdf6,
            BumpChkLoop: 0xbdf8, MatchBump: 0xbe01 }, tables: { BrickQBlockMetatiles: '0xbde8' } },
    chunks: { cases: 16, spans: [[0xbe02, 0xbe70]], expectedIds: [1, 2, 3],
        nodes: { BrickShatter: 0xbe02, CheckTopOfBlock: 0xbe1f, TopEx: 0xbe40, SpawnBrickChunks: 0xbe41 } },
    lifetime: { cases: 32, spans: [[0xbe70, 0xbed4]], expectedIds: [1, 2, 3, 4, 5, 6],
        nodes: { BlockObjectsCore: 0xbe70, ChkTop: 0xbeaa, BouncingBlockHandler: 0xbeb3, KillBlock: 0xbecf, UpdSte: 0xbed1 } },
    replacement: { cases: 32, spans: [[0xbed4, 0xbf02]], expectedIds: [1],
        nodes: { BlockObjMT_Updater: 0xbed4, UpdateLoop: 0xbed6, NextBUpd: 0xbefe } },
};

function exactList(actual, expected, message) {
    check(actual.length === expected.length && actual.every((value, index) => value === expected[index]), message);
}

function checkRom(mode, prg) {
    const read = (address, length) => prg.subarray(address - 0x8000, address - 0x8000 + length);
    if (mode === 'head') exactList(read(0xbceb, 2), [4, 18], 'Block Y table differs');
    if (mode === 'bump') {
        exactList(read(0xbde8, 14), [0xc1, 0xc0, 0x5f, 0x60, 0x55, 0x56, 0x57, 0x58, 0x59,
            0x5a, 0x5b, 0x5c, 0x5d, 0x5e], 'Block metatile table differs');
        exactList(read(0xbdd2, 8), [0xa9, 0, 0x2c, 0xa9, 2, 0x2c, 0xa9, 3], 'Block entry overlap differs');
        exactList(ranges(0, 9).map(index => read(0xbdc0, 18).readUInt16LE(index * 2)),
            [0xbdd2, 0xbb38, 0xbb38, 0xbdd8, 0xbdd2, 0xbddf, 0xbdd5, 0xbb38, 0xbdd8], 'Block vector differs');
    }
    if (mode === 'lifetime') exactList(read(0xbeb1, 2), [0xb0, 0x1c], 'Source-unconditional BCS differs');
}

function collect(directory, mode, config, branches) {
    const hits = new Map();
    const children = new Set();
    const slots = new Set();
    const coins = [];
    const rows = [];
    const binary = name => path.join(directory, name);
    const kinds = mode === 'head' ? ['caller', 'check'] : ['caller', 'check', 'child'];
    for (const number of ranges(0, config.cases)) {
        const record = extension => binary('block-' + mode + '-' + number + '.' + extension);
        const witness = extension => binary('coverage-' + number + '.' + extension);
        const snapshot = sameFiles([record('bin'), witness('bin')]);
        sameFiles([record('msfr'), witness('msfr'), binary('unobserved-' + number + '.msfr')]);
        const calls = fs.readFileSync(record('calls'));
        check(calls.length >= 8 && calls.length >= 8 + calls[5] * 4098, number + ': truncated child records');
        const ids = ranges(0, calls[5]).map(index => calls[8 + index * 4098]);
        for (const id of ids) children.add(id);
        if (mode === 'lifetime') slots.add(snapshot[6]);
        if (mode === 'replacement') for (const index of ranges(0, ids.length)) slots.add(calls[9 + index * 4098]);
        if (mode === 'bump') {
            check(ids[0] === 1, number + ': missing initial top check');
            if (calls[2058 + 0x75e] !== calls[10 + 0x75e]) coins.push(number);
        } else if (mode === 'chunks' && ids.includes(1)) {
            coins.push(number);
        }
        coverage(record('csv'), hits, branches);
        for (const kind of kinds) {
            const args = [record(kind === 'child' ? 'calls' : 'bin')];
            if (kind === 'caller') args.push(record('calls'));
            const accepted = kind === 'caller' || mode === 'bump' ? [0] : [0, 1];
            const results = [32, 64].map(bits => ({ case: number, bits, kind,
                ...nativeCheck(binary(mode + '-' + kind + bits + '.exe'), args, accepted) }));
            if (kind !== 'caller' && mode !== 'bump') {
                check(results[0].differences === results[1].differences &&
                    (mode !== 'head' || results[0].exit === results[1].exit), number + ': width diagnostics differ');
            }
            rows.push(...results);
        }
    }
    requireHits(hits, Object.values(config.nodes), mode);
    exactList([...children].sort(), config.expectedIds, 'Wrong child IDs');
    if (mode === 'lifetime' || mode === 'replacement') exactList([...slots].sort(), [0, 1], 'Missing a block slot');
    if (mode === 'bump') exactList(coins, ranges(30, 60), 'Wrong above-block coin cases');
    if (mode === 'chunks') exactList(coins, [8, 9, 10, 11], 'Wrong shatter coin cases');
    if (mode === 'lifetime') check(branches.has(0xbeb1), 'Missing source-unconditional BCS');
    for (const [pc, [fallthrough, taken]] of branches) {
        check(taken > 0 && (mode === 'lifetime' && pc === 0xbeb1 ? fallthrough === 0 : fallthrough > 0),
            'Original ROM missed a required branch outcome at ' + h(pc));
    }
    return { rows, coins };
}

function report(mode, config, branches, rows, coins) {
    const nodes = Object.fromEntries(Object.entries(config.nodes).map(([name, pc]) => [name, h(pc)]));
    const common = { callerChecks: config.cases * 2, nodes, branches: addresses(branches) };
    const actual = rows.filter(row => row.kind === 'check');
    const productionFailures = actual.filter(row => row.exit !== 0);
    const productionMatches = actual.length - productionFailures.length;
    const childFailures = rows.filter(row => row.kind === 'child' && row.exit !== 0);
    const lines = row => row.differences.split(/\r?\n/).filter(line => line.length);
    if (mode === 'head') {
        return [{ ...common, persistentBytes: 1791, tables: config.tables, productionMatches,
            productionFailures: productionFailures.map(({ case: number, bits, exit, differences }) =>
                ({ case: number, bits, exit, differences })) },
        '144 caller matches; ' + productionMatches + ' actual matches; ' + productionFailures.length +
            ' child failures; ' + branches.size + ' two-outcome branches'];
    }
    if (mode === 'bump') {
        return [{ ...common, productionMatches, childChecks: 120, productionFailures, tables: config.tables,
            coinAboveCases: coins },
        '120 caller, 120 actual, 120 independent child matches; ' + branches.size + ' two-outcome branches; 30 coin-above cases'];
    }
    const counts = { productionMatches, productionFailures, childFailures };
    if (mode === 'chunks') {
        const persistentMatches = actual.filter(row =>
            lines(row).every(line => !line.includes('original=') || line.slice(0, 4) === '0002')).length;
        return [{ ...common, comparedBytes: 1794, coinAboveCases: coins, persistentMatches, ...counts },
            '32 caller matches; ' + persistentMatches + ' persistent matches; ' + productionFailures.length +
            ' expanded actual failures; ' + branches.size + ' two-outcome branches'];
    }
    for (const row of productionFailures) {
        check(lines(row).length && lines(row).every(line => {
            if (!/^[0-9a-f]{4}/i.test(line)) return false;
            const offset = parseInt(line.slice(0, 4), 16);
            return mode === 'lifetime' ? offset >= 0x200 && offset < 0x300 : [0x301, 0x306].includes(offset);
        }), 'Unexpected block production difference');
    }
    for (const row of childFailures) {
        const allowed = mode === 'lifetime' ? / id [56] differs/ : / id 1 differs/;
        check(lines(row).every(line => !line.startsWith('child ') || allowed.test(line)), 'Unexpected child difference');
    }
    const remainder = mode === 'lifetime' ?
        { comparedBytes: 1791, observedSlots: [0, 1] } : { comparedBytes: 1794, childSlots: [0, 1] };
    const description = mode === 'lifetime' ? 'drawing failures; six two-outcome branches and source-unconditional BCS' :
        'VRAM-child failures; three two-outcome branches';
    return [{ ...common, ...remainder, ...counts }, '64 caller matches; ' + productionMatches +
        ' actual matches; ' + productionFailures.length + ' retained ' + description];
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(configs, mode) && input && rom && !extra.length,
        'Usage: node verify_block_snapshots.js <head|bump|chunks|lifetime|replacement> <build-dir> <rom>');
    const directory = recorderDirectory(input);
    const config = configs[mode];
    const prg = originalProgram(rom);
    checkRom(mode, prg);
    const branches = branchRanges(prg, config.spans);
    checkScope(directory, [...Object.keys(config.nodes), ...Object.keys(config.tables || {})]);
    const { rows, coins } = collect(directory, mode, config, branches);
    const [receipt, message] = report(mode, config, branches, rows, coins);
    fs.writeFileSync(path.join(directory, 'block-' + mode + '-verified.json'), JSON.stringify(receipt, null, 2) + '\n');
    console.log(message);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
