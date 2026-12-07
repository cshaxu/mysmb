'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { inspect } = require('node:util');
const { addresses, branchRanges, checkScope, coverage, nativeCheck, originalProgram, sameFiles,
    check, h, ranges, recorderDirectory, requireHits } = require('../snapshot_route_io.js');

const modes = {
    dispatch: { first: 0xb624, end: 0xb687, nodes: 5, cases: 32, persistent: 1784, title: '64 caller' },
    core: { first: 0xb689, end: 0xb6f9, nodes: 6, cases: 32, persistent: 1784, title: '64 core caller',
        literal: [0xb687, [0x40, 0xc0]], data: ['FireballXSpdData'] },
    bubble: { first: 0xb6f9, end: 0xb74b, nodes: 8, cases: 30, persistent: 1785,
        literal: [0xb74b, [0xff, 0x50, 0x40, 0x20]], data: ['Bubble_MForceData', 'BubbleTimerData'] },
    timer: { first: 0xb74f, end: 0xb7a4, nodes: 4, cases: 16, persistent: 1791, title: '32 timer caller' },
};

function checkLiteral(prg, [address, bytes]) {
    const start = address - 0x8000;
    check(prg.subarray(start, start + bytes.length).equals(Buffer.from(bytes)), 'Wrong ROM constants at ' + h(address));
}

function readRecords(directory, mode, config, branches) {
    const at = name => path.join(directory, name);
    const hits = new Map();
    const production = [];
    const setups = new Set();
    const randoms = new Set();
    for (const number of ranges(0, config.cases)) {
        const file = suffix => at(mode + '-' + number + '.' + suffix);
        const snapshot = sameFiles([file('bin'), at('coverage-' + number + '.bin')]);
        sameFiles([file('msfr'), at('coverage-' + number + '.msfr'), at('unobserved-' + number + '.msfr')]);
        coverage(file('csv'), hits, branches);
        if (mode === 'bubble') {
            check(snapshot.length === 4104 && snapshot.subarray(0, 5).equals(Buffer.from([77, 83, 66, 80, 1])),
                number + ': wrong bubble snapshot format');
            setups.add(snapshot[5] + ':' + snapshot[6]);
            randoms.add(snapshot[2063]);
        }
        const results = [32, 64].map(bits => {
            if (mode !== 'bubble') nativeCheck(at(mode + '-caller' + bits + '.exe'), [file('bin'), file('calls')], [0]);
            return { case: number, bits, ...nativeCheck(at(mode + '-check' + bits + '.exe'), [file('bin')],
                mode === 'bubble' ? [0] : [0, 1]) };
        });
        if (mode !== 'bubble') {
            check(results[0].exit === results[1].exit && results[0].differences === results[1].differences,
                number + ': native widths disagree');
        }
        production.push(...results);
    }
    if (mode === 'bubble') {
        check(setups.size === 6 && [1, 2].every(entry => [0, 1, 2].every(slot => setups.has(entry + ':' + slot))),
            'Missing bubble entry/slot pair');
        check(randoms.size === 2 && randoms.has(0) && randoms.has(1), 'Missing bubble random result');
    }
    return { hits, production };
}

function report(directory, mode, config, nodes, branches, production) {
    const evidence = { persistentBytes: config.persistent, branches: addresses(branches), nodes };
    let result;
    if (mode === 'bubble') {
        const rawBytes = fs.readdirSync(directory, { withFileTypes: true }).reduce((total, file) =>
            total + (file.isFile() && /\.(bin|csv|msfr)$/.test(file.name) ?
                fs.statSync(path.join(directory, file.name)).size : 0), 0);
        check(rawBytes < 4000000, 'Bubble evidence size limit exceeded');
        result = { actualChecks: production.length, ...evidence, rawBytes, childSubstitution: false };
        console.log(inspect(result, { depth: null }));
    } else {
        const productionFailures = production.filter(row => row.exit !== 0);
        result = { callerChecks: config.cases * 2, ...evidence,
            productionMatches: production.length - productionFailures.length,
            productionFailures, wholeCallClaim: false,
            limits: 'Caller checks use observed original child returns; production failures remain failures.' };
        console.log(config.title + ' checks pass; source branch outcomes:', branches.size);
        console.log('Actual production calls:', result.productionMatches, 'matches,', productionFailures.length, 'failures.');
    }
    fs.writeFileSync(path.join(directory, mode + '-verified.json'), JSON.stringify(result, null, 2) + '\n');
}

try {
    const [mode, input, rom, ...extra] = process.argv.slice(2);
    check(Object.hasOwn(modes, mode) && input && rom && !extra.length,
        'Usage: node verify_actor_timer_snapshots.js <dispatch|core|bubble|timer> <build-dir> <rom>');
    const directory = recorderDirectory(input);
    const config = modes[mode];
    const prg = originalProgram(rom);
    const branches = branchRanges(prg, [[config.first, config.end]]);
    if (config.literal) checkLiteral(prg, config.literal);
    const nodes = JSON.parse(fs.readFileSync(path.join(directory, mode + '-symbols.json'), 'utf8'));
    check(Object.keys(nodes).length === config.nodes, 'Wrong number of source nodes');
    checkScope(directory, Object.keys(nodes));
    const { hits, production } = readRecords(directory, mode, config, branches);
    requireHits(hits, Object.entries(nodes).filter(([name]) => !config.data?.includes(name))
        .map(([, address]) => parseInt(address, 16)), mode);
    for (const [pc, values] of branches) check(values.every(Boolean), 'Incomplete branch at ' + h(pc));
    report(directory, mode, config, nodes, branches, production);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
