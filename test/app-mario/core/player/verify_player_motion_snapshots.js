'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const modes = {
    movement: { spans: [[0xb329, 0xb351], [0xb359, 0xb3c7]], cases: [0, 37], nodes: 15 },
    climbing: { spans: [[0xb3cf, 0xb424]], cases: [37, 109], nodes: 8, expectedBranches: 5, tableBytes: 8,
        usesNode: name => !name.startsWith('ClimbAdder'),
        limits: 'ClimbingSub entry/return proof; preceding physics remains separate.',
        message: '144 original/native climbing checks pass; five branches both outcomes; eight table bytes match.' },
    physics: { spans: [[0xb450, 0xb58c]], cases: [109, 182], nodes: 28, tableBytes: 44,
        usesNode: (_, pc) => pc >= 0xb450, unreachablePc: 0xb52b,
        unreachableReason: 'Preceding BCS at B529 already consumes C=1.',
        limits: 'PlayerPhysicsSub entry/return proof; downstream movement and animation remain separate.',
        message: '146 original/native physics checks pass; all reachable branch outcomes; 44 table bytes match.' },
    'animation-friction': { spans: [[0xb58f, 0xb624]], cases: [182, 246], nodes: 12, tableBytes: 3,
        usesNode: name => name !== 'PlayerAnimTmrData', unreachablePc: 0xb5d9,
        unreachableReason: 'Preceding BPL at B5D7 already consumes N=0.',
        limits: 'Separate actual animation and friction calls; not whole-frame parity.',
        message: '256 original/native animation/friction checks pass; three table bytes match.' },
};

function bindData(mode, prg) {
    const bytes = (start, expected) => check(prg.subarray(start, start + expected.length).equals(Buffer.from(expected)),
        'ROM data differs at ' + h(start + 0x8000));
    if (mode === 'movement') {
        check([0xb35a, 0xb376, 0xb36d, 0xb3cf].every((entry, i) => prg.readUInt16LE(0x3351 + i * 2) === entry),
            'Movement dispatch vector differs');
    } else if (mode === 'climbing') {
        bytes(0x33c7, [14, 4, 252, 242, 0, 0, 255, 255]);
    } else if (mode === 'physics') {
        bytes(0x3424, [32, 32, 30, 40, 40, 13, 4, 112, 112, 96, 144, 144, 10, 9,
            252, 252, 252, 251, 251, 254, 255, 0, 0, 0, 0, 0, 128, 0, 216, 232, 240,
            40, 24, 16, 12, 228, 152, 208, 0, 255, 1, 0, 32, 255]);
        bytes(0x3529, [0xb0, prg[0x352a], 0x90]);
    } else {
        bytes(0x358c, [2, 4, 7]);
        bytes(0x35d7, [0x10, prg[0x35d8], 0x30]);
    }
}

function climbingSides(file, indices) {
    const calls = fs.readFileSync(file);
    check(calls.subarray(0, 5).equals(Buffer.from([77, 83, 87, 67, 1])) &&
        calls.length === 8 + calls[5] * 4098, 'Invalid movement child records');
    for (let offset = 8; offset < calls.length; offset += 4098) {
        if (calls[offset] !== 6) continue;
        const entry = offset + 2;
        const allowed = calls[entry + 0xc] & calls[entry + 0x490];
        if (allowed && calls[entry + 0x789] === 0) {
            indices.add((allowed & 1 ? 0 : 2) + Number(calls[entry + 0x33] !== 1));
        }
    }
}

function compareCases(directory, mode, config, branches) {
    const file = name => path.join(directory, name);
    const hits = new Map();
    const production = [];
    const indices = new Set();
    const isMovement = mode === 'movement';
    const prefix = mode.replace('-', '_');
    for (const number of ranges(...config.cases)) {
        const record = ext => file('movement-' + number + '.' + ext);
        sameFiles([record('bin'), file('coverage-' + number + '.bin')]);
        sameFiles([record('msfr'), file('coverage-' + number + '.msfr'), file('unobserved-' + number + '.msfr')]);
        coverage(record('csv'), hits, branches);
        if (mode === 'climbing') climbingSides(record('calls'), indices);
        const results = [32, 64].map(bits => {
            if (isMovement) nativeCheck(file('movement-caller' + bits + '.exe'), [record('bin'), record('calls')], [0]);
            const evidence = record(isMovement ? 'bin' : 'calls');
            return { case: number, bits,
                ...nativeCheck(file(prefix + '-check' + bits + '.exe'), [evidence], isMovement ? [0, 1] : [0]) };
        });
        check(results[0].exit === results[1].exit && results[0].differences === results[1].differences,
            number + ': native widths disagree');
        production.push(...results);
    }
    if (mode === 'climbing') check(indices.size === 4, 'Missing climbing side witnesses');
    return { hits, production };
}

function main(directory, mode, config, prg) {
    bindData(mode, prg);
    const branches = branchRanges(prg, config.spans);
    if (config.expectedBranches) check(branches.size === config.expectedBranches, 'Wrong number of branches');
    if (config.unreachablePc) check(branches.has(config.unreachablePc), 'Missing source-constrained branch');
    const nodes = JSON.parse(fs.readFileSync(path.join(directory, mode + '-symbols.json'), 'utf8'));
    check(Object.keys(nodes).length === config.nodes, 'Wrong source node count');
    checkScope(directory, Object.keys(nodes));
    const { hits, production } = compareCases(directory, mode, config, branches);
    const code = Object.entries(nodes).map(([name, pc]) => [name, parseInt(pc, 16)]);
    requireHits(hits, code.filter(([name, address]) => !config.usesNode || config.usesNode(name, address))
        .map(([, address]) => address), mode);
    for (const [pc, pair] of branches) {
        check(pair[1] > 0 && (pc === config.unreachablePc ? pair[0] === 0 : pair[0] > 0),
            'Wrong original branch witnesses at ' + h(pc));
    }
    const common = { persistentBytes: 1784, branches: addresses(branches), nodes };
    let summary;
    if (mode === 'movement') {
        const productionFailures = production.filter(row => row.exit !== 0);
        summary = { callerChecks: production.length, ...common,
            productionMatches: production.length - productionFailures.length, productionFailures,
            wholeCallClaim: false, limits: 'Caller checks use observed original child returns; production failures remain failures.' };
        console.log('74 caller checks pass; source branch outcomes:', branches.size);
        console.log('Actual production calls:', summary.productionMatches, 'matches,', productionFailures.length, 'failures.');
    } else {
        summary = { nativeChecks: production.length * (mode === 'animation-friction' ? 2 : 1),
            ...common, tableBytes: config.tableBytes, limits: config.limits };
        if (config.unreachablePc) summary.unreachable = { [h(config.unreachablePc) + ':fallthrough']: config.unreachableReason };
        console.log(config.message);
    }
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(summary, null, 2) + '\n');
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(modes, mode) && input && rom && !extra.length,
        'Usage: node verify_player_motion_snapshots.js <movement|climbing|physics|animation-friction> <build-dir> <rom>');
    main(recorderDirectory(input), mode, modes[mode], originalProgram(rom));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
