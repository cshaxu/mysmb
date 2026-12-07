'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('./snapshot_route_io.js');

const modes = {
    jumpspring: { span: [0xb8ba, 0xb91e], cases: 32, nodes: 7,
        data: [[0xb8b6, [8, 16, 8, 0]]], code: name => name !== 'Jumpspring_Y_PosData' },
    'hammer-chain': { span: [0xba94, 0xbb38], cases: 63, nodes: 10, oneWay: 0xbb26,
        data: [[0xba89, [4, 4, 4, 5, 5, 5, 6, 6, 6]], [0xba92, [0x10, 0xf0]]],
        code: name => !name.endsWith('Data') },
    'misc-lifetime': { span: [0xbb96, 0xbbf8], cases: 42, nodes: 6 },
};

function miscWitness(data, callFile, scroll, carries, children) {
    const ram = data.subarray(8, 2056);
    const amount = ram[0x775];
    scroll.add(amount);
    children.push(fs.readFileSync(callFile)[5]);
    for (const slot of ranges(0, 9)) {
        const state = ram[0x2a + slot];
        if (state > 1 && state < 0x80) carries.add(ram[0x93 + slot] + amount > 255);
    }
}

function run(directory, mode, config, prg) {
    const file = name => path.join(directory, name);
    const branches = branchRanges(prg, [config.span]);
    if (config.oneWay) check(branches.has(config.oneWay), 'Missing one-way branch');
    for (const [addr, values] of config.data || []) {
        check(prg.subarray(addr - 0x8000, addr - 0x8000 + values.length).equals(Buffer.from(values)),
            'Unexpected source table at ' + h(addr));
    }
    const nodes = JSON.parse(fs.readFileSync(file(mode + '-symbols.json'), 'utf8'));
    check(Object.keys(nodes).length === config.nodes, 'Wrong source node count');
    checkScope(directory, Object.keys(nodes));
    const hits = new Map();
    const scroll = new Set();
    const carries = new Set();
    const children = [];
    const production = [];
    for (const number of ranges(0, config.cases)) {
        const record = (prefix, ext) => file(prefix + '-' + number + '.' + ext);
        const bin = record(mode, 'bin');
        const calls = record(mode, 'calls');
        const snapshot = sameFiles([bin, record('coverage', 'bin')]);
        sameFiles([record(mode, 'msfr'), record('coverage', 'msfr'), record('unobserved', 'msfr')]);
        if (mode === 'misc-lifetime') miscWitness(snapshot, calls, scroll, carries, children);
        coverage(record(mode, 'csv'), hits, branches);
        const widths = [32, 64].map(bits => {
            nativeCheck(file(mode + '-caller' + bits + '.exe'), [bin, calls], [0]);
            return { case: number, bits, ...nativeCheck(file(mode + '-check' + bits + '.exe'), [bin], [0, 1]) };
        });
        check(widths[0].exit === widths[1].exit && widths[0].differences === widths[1].differences,
            number + ': native width mismatch');
        production.push(...widths);
    }
    if (mode === 'misc-lifetime') {
        check(scroll.size === 2 && scroll.has(0) && scroll.has(1) && carries.size === 2 &&
            children[36] === 0 && Math.max(...children) === 45, 'Missing scroll or child-count witness');
    }
    const addressesUsed = Object.entries(nodes).filter(([name]) => !config.code || config.code(name))
        .map(([, pc]) => parseInt(pc, 16));
    requireHits(hits, addressesUsed, mode);
    for (const [pc, [fallthrough, taken]] of branches) {
        check(taken > 0 && (pc === config.oneWay ? fallthrough === 0 : fallthrough > 0),
            'Wrong source branch witness at ' + h(pc));
    }
    const productionFailures = production.filter(row => row.exit !== 0);
    const result = { callerChecks: production.length, persistentBytes: 1791, branches: addresses(branches), nodes,
        productionMatches: production.length - productionFailures.length, productionFailures,
        wholeCallClaim: false, limits: 'Caller checks use observed original child returns; production failures remain failures.' };
    fs.writeFileSync(file(mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(result.callerChecks + ' ' + mode + ' caller checks pass; source branch outcomes:', branches.size);
    console.log('Actual production calls:', result.productionMatches, 'matches,', productionFailures.length, 'failures.');
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(modes, mode) && input && rom && !extra.length,
        'Usage: node verify_misc_actor_snapshots.js <jumpspring|hammer-chain|misc-lifetime> <build-dir> <rom>');
    run(recorderDirectory(input), mode, modes[mode], originalProgram(rom));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
